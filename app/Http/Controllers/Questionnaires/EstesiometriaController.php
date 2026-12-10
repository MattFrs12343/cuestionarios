<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\Estesiometria;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class EstesiometriaController extends Controller
{
    use RestrictsQuestionnaireByTeam, HandlesAttachments, HandlesSignatureUploads;

    private const SIGNATURE_FIELDS = ['assinatura_paciente'];

    private const CORES = ['Verde', 'Azul', 'Violeta', 'Vermelho', 'Laranja/Rosa'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = Estesiometria::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo'], ['nome_completo', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        // No mandamos al listado la firma (LONGTEXT base64) ni el pedido
        // medico: no se muestran en la tabla y engordaban el payload de
        // cada pagina (el EEG, con mas registros/fotos, era el que mas sufria).
        $questionnaires->through(fn ($q) => $q->makeHidden(['assinatura_paciente', 'pedido_medico']));

        return Inertia::render('Questionnaires/Estesiometria/Index', [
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
        return Inertia::render('Questionnaires/Estesiometria/Create');
    }

    private function rules(): array
    {
        return [
            'clinica' => 'nullable|string|max:255',
            'data_exame' => 'required|date',
            'nome_completo' => 'required|string|max:255',
            'data_nascimento' => 'required|date',
            'sexo' => 'required|in:Masculino,Feminino',

            'nome_avaliador' => 'nullable|string|max:255',
            'crm_rg' => 'nullable|string|max:255',
            'diagnostico' => 'nullable|string|max:255',

            'dormencia_formigamento' => 'boolean',
            'dificuldade_sentir_objetos' => 'boolean',
            'feridas_sem_dor' => 'boolean',
            'diagnostico_diabetes_hanseniase' => 'boolean',
            'cirurgia_fratura_recente' => 'boolean',
            'medicamentos_sistema_nervoso' => 'boolean',

            'pontos_pes' => 'nullable|array',
            'pontos_pes.*.ponto' => 'required|string',
            'pontos_pes.*.sentiu' => 'nullable|boolean',
            'pontos_pes.*.cor_direito' => 'nullable|in:' . implode(',', self::CORES),
            'pontos_pes.*.cor_esquerdo' => 'nullable|in:' . implode(',', self::CORES),

            'pontos_maos' => 'nullable|array',
            'pontos_maos.*.ponto' => 'required|string',
            'pontos_maos.*.sentiu' => 'nullable|boolean',
            'pontos_maos.*.cor_direita' => 'nullable|in:' . implode(',', self::CORES),
            'pontos_maos.*.cor_esquerda' => 'nullable|in:' . implode(',', self::CORES),

            'pes_percent_acerto_d' => 'nullable|numeric|min:0|max:100',
            'pes_percent_acerto_e' => 'nullable|numeric|min:0|max:100',
            'pes_classificacao' => 'nullable|in:Normal,Leve,Moderada,Grave',
            'maos_percent_acerto_d' => 'nullable|numeric|min:0|max:100',
            'maos_percent_acerto_e' => 'nullable|numeric|min:0|max:100',
            'maos_classificacao' => 'nullable|in:Normal,Leve,Moderada,Grave',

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

        $model = Estesiometria::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.estesiometria.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(Estesiometria $estesiometria): Response
    {
        $this->authorizeTeamAccess($estesiometria);

        $estesiometria->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/Estesiometria/Show', [
            'questionnaire' => $estesiometria->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($estesiometria, 'assinatura_paciente', 'estesiometria'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(Estesiometria $estesiometria): Response
    {
        $this->authorizeTeamAccess($estesiometria);

        $estesiometria->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/Estesiometria/Edit', [
            'questionnaire' => $estesiometria->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($estesiometria, 'assinatura_paciente', 'estesiometria'),
        ]);
    }

    public function update(Request $request, Estesiometria $estesiometria)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($estesiometria);

        \App\Support\BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, $this->rules()));
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($estesiometria->pedido_medico) {
                Storage::disk('private')->delete($estesiometria->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($estesiometria, $request, self::SIGNATURE_FIELDS, $validated);

        $request->validate($this->attachmentRules());

        $estesiometria->update($this->withPriority($request, $validated));

        $this->storeAttachments($estesiometria, $request);

        return redirect()->route('questionnaires.estesiometria.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(Estesiometria $estesiometria)
    {
        $this->authorizeTeamAccess($estesiometria);

        if ($estesiometria->pedido_medico) {
            Storage::disk('private')->delete($estesiometria->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($estesiometria->{$field});
        }

        $estesiometria->delete();

        return redirect()->route('questionnaires.estesiometria.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
