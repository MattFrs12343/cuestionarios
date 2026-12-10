<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\MiniExameMental;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class MiniExameMentalController extends Controller
{
    use RestrictsQuestionnaireByTeam, HandlesAttachments, HandlesSignatureUploads;

    /** Campos de firma/dibujo (SignaturePad) de este cuestionario. */
    private const SIGNATURE_FIELDS = ['assinatura_paciente', 'desenho_copia'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = MiniExameMental::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo', 'rg_ou_cpf'], ['nome_completo', 'rg_ou_cpf', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        // No mandamos al listado la firma (LONGTEXT base64) ni el pedido
        // medico: no se muestran en la tabla y engordaban el payload de
        // cada pagina (el EEG, con mas registros/fotos, era el que mas sufria).
        $questionnaires->through(fn ($q) => $q->makeHidden(['assinatura_paciente', 'pedido_medico']));

        return Inertia::render('Questionnaires/MiniExameMental/Index', [
            'questionnaires' => $questionnaires,
            'filters' => array_filter($request->only(['priority', 'search', 'date_from', 'date_to', 'clinica', 'sort', 'direction']), function ($value) {
                return $value !== null && $value !== '';
            }),
            'can' => [
                'create' => $user->canQuestionnaire('create'),
                'edit' => $user->canQuestionnaire('edit'),
                'delete' => $user->canQuestionnaire('delete'),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Questionnaires/MiniExameMental/Create');
    }

    private function rules(): array
    {
        return [
            'nome_completo' => 'required|string|max:255',
            'rg_ou_cpf' => 'required|string|max:255',
            'data_nascimento' => 'required|date',
            'sexo' => 'required|in:Masculino,Feminino',
            'clinica' => 'nullable|string|max:255',
            'data_exame' => 'required|date',
            'escolaridade' => 'nullable|string|max:100',
            'pontuacao_orientacao_temporal' => 'nullable|integer|min:0|max:5',
            'pontuacao_orientacao_espacial' => 'nullable|integer|min:0|max:5',
            'pontuacao_registro' => 'nullable|integer|min:0|max:3',
            'pontuacao_atencao_calculo' => 'nullable|integer|min:0|max:5',
            'pontuacao_evocacao' => 'nullable|integer|min:0|max:3',
            'pontuacao_linguagem' => 'nullable|integer|min:0|max:8',
            'pontuacao_desenho' => 'nullable|integer|min:0|max:1',
            'pontuacao_total' => 'nullable|integer|min:0|max:30',
            'nome_avaliador' => 'nullable|string|max:255',
            'cid' => 'nullable|string|max:255',
            'comentario' => 'nullable|string',
            'pedido_medico' => 'nullable|file|image|max:10240',
        ] + $this->signatureRules(self::SIGNATURE_FIELDS);
    }

    public function store(Request $request)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        \App\Support\BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, $this->rules()));
        $validated['team_id'] = $this->currentTeam($request)->id;
        $validated['created_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        }

        $this->applySignatureFields(null, $request, self::SIGNATURE_FIELDS, $validated);

        $request->validate($this->attachmentRules());

        $model = MiniExameMental::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.mini-exame-mental.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(MiniExameMental $miniExameMental): Response
    {
        $this->authorizeTeamAccess($miniExameMental);

        $miniExameMental->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/MiniExameMental/Show', [
            'questionnaire' => $miniExameMental->makeHidden(self::SIGNATURE_FIELDS),
            'pedidoMedicoUrl' => $miniExameMental->pedido_medico
                ? route('pedidos-medicos.show', ['type' => 'mini-exame-mental', 'id' => $miniExameMental->id])
                : null,
            'assinaturaPacienteUrl' => $this->signatureUrl($miniExameMental, 'assinatura_paciente', 'mini-exame-mental'),
            'desenhoCopiaUrl' => $this->signatureUrl($miniExameMental, 'desenho_copia', 'mini-exame-mental'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(MiniExameMental $miniExameMental): Response
    {
        $this->authorizeTeamAccess($miniExameMental);

        $miniExameMental->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/MiniExameMental/Edit', [
            'questionnaire' => $miniExameMental->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($miniExameMental, 'assinatura_paciente', 'mini-exame-mental'),
            'desenhoCopiaUrl' => $this->signatureUrl($miniExameMental, 'desenho_copia', 'mini-exame-mental'),
        ]);
    }

    public function update(Request $request, MiniExameMental $miniExameMental)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($miniExameMental);

        \App\Support\BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, $this->rules()));
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($miniExameMental->pedido_medico) {
                Storage::disk('private')->delete($miniExameMental->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($miniExameMental, $request, self::SIGNATURE_FIELDS, $validated);

        $request->validate($this->attachmentRules());

        $miniExameMental->update($this->withPriority($request, $validated));

        $this->storeAttachments($miniExameMental, $request);

        return redirect()->route('questionnaires.mini-exame-mental.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(MiniExameMental $miniExameMental)
    {
        $this->authorizeTeamAccess($miniExameMental);

        if ($miniExameMental->pedido_medico) {
            Storage::disk('private')->delete($miniExameMental->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($miniExameMental->{$field});
        }

        $miniExameMental->delete();

        return redirect()->route('questionnaires.mini-exame-mental.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
