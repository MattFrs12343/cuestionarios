<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\RastreioCognitivo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class RastreioCognitivoController extends Controller
{
    use RestrictsQuestionnaireByTeam, HandlesAttachments, HandlesSignatureUploads;

    private const SIGNATURE_FIELDS = ['assinatura_paciente', 'desenho_visoespacial', 'desenho_atencao', 'desenho_evocacao_tardia', 'desenho_orientacao'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = RastreioCognitivo::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo', 'rg_ou_cpf'], ['nome_completo', 'rg_ou_cpf', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        // No mandamos al listado la firma (LONGTEXT base64) ni el pedido
        // medico: no se muestran en la tabla y engordaban el payload de
        // cada pagina (el EEG, con mas registros/fotos, era el que mas sufria).
        $questionnaires->through(fn ($q) => $q->makeHidden(['assinatura_paciente', 'pedido_medico']));

        return Inertia::render('Questionnaires/RastreioCognitivo/Index', [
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
        return Inertia::render('Questionnaires/RastreioCognitivo/Create');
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
            'pontuacao_visoespacial' => 'nullable|integer|min:0|max:5',
            'pontuacao_nomeacao' => 'nullable|integer|min:0|max:3',
            'pontuacao_atencao' => 'nullable|integer|min:0|max:6',
            'pontuacao_linguagem' => 'nullable|integer|min:0|max:3',
            'pontuacao_abstracao' => 'nullable|integer|min:0|max:2',
            'pontuacao_evocacao_tardia' => 'nullable|integer|min:0|max:5',
            'pontuacao_orientacao' => 'nullable|integer|min:0|max:6',
            'ajuste_escolaridade' => 'boolean',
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

        $model = RastreioCognitivo::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.rastreio-cognitivo.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(RastreioCognitivo $rastreioCognitivo): Response
    {
        $this->authorizeTeamAccess($rastreioCognitivo);

        $rastreioCognitivo->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/RastreioCognitivo/Show', [
            'questionnaire' => $rastreioCognitivo->makeHidden(self::SIGNATURE_FIELDS),
            'pedidoMedicoUrl' => $rastreioCognitivo->pedido_medico
                ? route('pedidos-medicos.show', ['type' => 'rastreio-cognitivo', 'id' => $rastreioCognitivo->id])
                : null,
            'assinaturaPacienteUrl' => $this->signatureUrl($rastreioCognitivo, 'assinatura_paciente', 'rastreio-cognitivo'),
            'desenhoVisoespacialUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_visoespacial', 'rastreio-cognitivo'),
            'desenhoAtencaoUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_atencao', 'rastreio-cognitivo'),
            'desenhoEvocacaoTardiaUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_evocacao_tardia', 'rastreio-cognitivo'),
            'desenhoOrientacaoUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_orientacao', 'rastreio-cognitivo'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(RastreioCognitivo $rastreioCognitivo): Response
    {
        $this->authorizeTeamAccess($rastreioCognitivo);

        $rastreioCognitivo->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/RastreioCognitivo/Edit', [
            'questionnaire' => $rastreioCognitivo->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($rastreioCognitivo, 'assinatura_paciente', 'rastreio-cognitivo'),
            'desenhoVisoespacialUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_visoespacial', 'rastreio-cognitivo'),
            'desenhoAtencaoUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_atencao', 'rastreio-cognitivo'),
            'desenhoEvocacaoTardiaUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_evocacao_tardia', 'rastreio-cognitivo'),
            'desenhoOrientacaoUrl' => $this->signatureUrl($rastreioCognitivo, 'desenho_orientacao', 'rastreio-cognitivo'),
        ]);
    }

    public function update(Request $request, RastreioCognitivo $rastreioCognitivo)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($rastreioCognitivo);

        \App\Support\BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, $this->rules()));
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($rastreioCognitivo->pedido_medico) {
                Storage::disk('private')->delete($rastreioCognitivo->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($rastreioCognitivo, $request, self::SIGNATURE_FIELDS, $validated);

        $request->validate($this->attachmentRules());

        $rastreioCognitivo->update($this->withPriority($request, $validated));

        $this->storeAttachments($rastreioCognitivo, $request);

        return redirect()->route('questionnaires.rastreio-cognitivo.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(RastreioCognitivo $rastreioCognitivo)
    {
        $this->authorizeTeamAccess($rastreioCognitivo);

        if ($rastreioCognitivo->pedido_medico) {
            Storage::disk('private')->delete($rastreioCognitivo->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($rastreioCognitivo->{$field});
        }

        $rastreioCognitivo->delete();

        return redirect()->route('questionnaires.rastreio-cognitivo.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
