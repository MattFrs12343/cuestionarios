<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\TdahAdulto;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class TdahAdultoController extends Controller
{
    use RestrictsQuestionnaireByTeam, HandlesAttachments, HandlesSignatureUploads;

    private const SIGNATURE_FIELDS = ['assinatura_paciente'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = TdahAdulto::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo'], ['nome_completo', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        // No mandamos al listado la firma (LONGTEXT base64) ni el pedido
        // medico: no se muestran en la tabla y engordaban el payload de
        // cada pagina (el EEG, con mas registros/fotos, era el que mas sufria).
        $questionnaires->through(fn ($q) => $q->makeHidden(['assinatura_paciente', 'pedido_medico']));

        return Inertia::render('Questionnaires/TdahAdulto/Index', [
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
        return Inertia::render('Questionnaires/TdahAdulto/Create');
    }

    private function rules(): array
    {
        return [
            'clinica' => 'nullable|string|max:255',
            'data_exame' => 'required|date',
            'nome_completo' => 'required|string|max:255',
            'data_nascimento' => 'required|date',
            'rg' => 'nullable|string|max:255',
            'peso' => 'nullable|numeric|min:0|max:999.99',
            'altura' => 'nullable|numeric|min:0|max:999.99',
            'sexo' => 'required|in:Masculino,Feminino',
            'solicitante' => 'nullable|string|max:255',

            'parte_a_respostas' => 'nullable|array|size:9',
            'parte_a_respostas.*' => 'nullable|integer|min:0|max:4',
            'parte_a_total' => 'nullable|integer|min:0|max:36',

            'parte_b_respostas' => 'nullable|array|size:9',
            'parte_b_respostas.*' => 'nullable|integer|min:0|max:4',
            'parte_b_total' => 'nullable|integer|min:0|max:36',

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

        $model = TdahAdulto::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.tdah-adulto.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(TdahAdulto $tdahAdulto): Response
    {
        $this->authorizeTeamAccess($tdahAdulto);

        $tdahAdulto->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/TdahAdulto/Show', [
            'questionnaire' => $tdahAdulto->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($tdahAdulto, 'assinatura_paciente', 'tdah-adulto'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(TdahAdulto $tdahAdulto): Response
    {
        $this->authorizeTeamAccess($tdahAdulto);

        $tdahAdulto->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/TdahAdulto/Edit', [
            'questionnaire' => $tdahAdulto->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($tdahAdulto, 'assinatura_paciente', 'tdah-adulto'),
        ]);
    }

    public function update(Request $request, TdahAdulto $tdahAdulto)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($tdahAdulto);

        \App\Support\BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, $this->rules()));
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($tdahAdulto->pedido_medico) {
                Storage::disk('private')->delete($tdahAdulto->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($tdahAdulto, $request, self::SIGNATURE_FIELDS, $validated);

        $request->validate($this->attachmentRules());

        $tdahAdulto->update($this->withPriority($request, $validated));

        $this->storeAttachments($tdahAdulto, $request);

        return redirect()->route('questionnaires.tdah-adulto.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(TdahAdulto $tdahAdulto)
    {
        $this->authorizeTeamAccess($tdahAdulto);

        if ($tdahAdulto->pedido_medico) {
            Storage::disk('private')->delete($tdahAdulto->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($tdahAdulto->{$field});
        }

        $tdahAdulto->delete();

        return redirect()->route('questionnaires.tdah-adulto.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
