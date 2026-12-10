<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\Dinamometro;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class DinamometroController extends Controller
{
    use RestrictsQuestionnaireByTeam, HandlesAttachments, HandlesSignatureUploads;

    private const SIGNATURE_FIELDS = ['assinatura_paciente'];

    private const CONTEXTOS = ['neurologico', 'ortopedico', 'geriatrico', 'pediatrico'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = Dinamometro::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo'], ['nome_completo', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        // No mandamos al listado la firma (LONGTEXT base64) ni el pedido
        // medico: no se muestran en la tabla y engordaban el payload de
        // cada pagina (el EEG, con mas registros/fotos, era el que mas sufria).
        $questionnaires->through(fn ($q) => $q->makeHidden(['assinatura_paciente', 'pedido_medico']));

        return Inertia::render('Questionnaires/Dinamometro/Index', [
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
        return Inertia::render('Questionnaires/Dinamometro/Create');
    }

    private function rules(): array
    {
        return [
            'clinica' => 'nullable|string|max:255',
            'data_exame' => 'required|date',
            'nome_completo' => 'required|string|max:255',
            'data_nascimento' => 'required|date',
            'sexo' => 'required|in:Masculino,Feminino',
            'peso' => 'nullable|numeric|min:0|max:999.99',
            'altura' => 'nullable|numeric|min:0|max:999.99',
            'dominancia' => 'nullable|in:Destro,Canhoto,Ambidestro',
            'profissao' => 'nullable|string|max:255',
            'responsavel_menor' => 'nullable|string|max:255',
            'diagnostico_principal' => 'nullable|string|max:255',
            'indicacao_avaliacao' => 'nullable|string',

            'contextos_clinicos' => 'nullable|array',
            'contextos_clinicos.*' => 'in:' . implode(',', self::CONTEXTOS),

            'doencas_cronicas' => 'nullable|string',
            'cirurgias_membro_superior' => 'nullable|string',
            'medicacoes_uso' => 'nullable|string',
            'fisioterapia_recente' => 'boolean',
            'lesao_previa_atual' => 'boolean',
            'lesao_previa_atual_qual' => 'nullable|string|max:255',
            'dor_atual' => 'nullable|integer|min:0|max:10',
            'dor_piora_com_forca' => 'boolean',
            'localizacao_dor' => 'nullable|string|max:255',

            'neuro_lado_afetado' => 'nullable|in:Direito,Esquerdo,Bilateral',
            'neuro_espasticidade' => 'boolean',
            'neuro_tremor' => 'boolean',
            'neuro_dominancia_igual_lado_afetado' => 'boolean',
            'neuro_melhor_efeito_medicacao' => 'boolean',

            'orto_fase_aguda_lesao' => 'boolean',
            'orto_dor_piora_forca' => 'boolean',
            'orto_quickdash_score' => 'nullable|numeric|min:0|max:100',
            'orto_fase_tratamento' => 'nullable|in:Aguda,Subaguda,Crônica',

            'geri_quedas_ultimo_ano' => 'boolean',
            'geri_num_medicamentos_dia' => 'nullable|integer|min:0|max:255',
            'geri_fragilidade_fried' => 'nullable|integer|min:0|max:5',
            'geri_classificacao_fragilidade' => 'nullable|in:Robusto,Pré-frágil,Frágil',
            'geri_comprometimento_cognitivo' => 'boolean',

            'pedi_dominancia_nao_definida' => 'boolean',
            'pedi_paralisia_cerebral_sindrome' => 'boolean',
            'pedi_segura_objetos_normalmente' => 'boolean',
            'pedi_coopera_teste' => 'boolean',
            'pedi_idade_cronologica_vs_desenvolvimento' => 'nullable|string|max:255',

            'dormiu_bem' => 'boolean',
            'esforco_fisico_24h' => 'boolean',
            'dor_desconforto_hoje' => 'boolean',
            'consentimento_tcle' => 'boolean',

            'tentativas' => 'nullable|integer|min:0|max:255',
            'intervalo_segundos' => 'nullable|integer|min:0|max:255',
            'mao_dominante_t1' => 'nullable|numeric|min:0|max:999.99',
            'mao_dominante_t2' => 'nullable|numeric|min:0|max:999.99',
            'mao_dominante_t3' => 'nullable|numeric|min:0|max:999.99',
            'mao_dominante_media' => 'nullable|numeric|min:0|max:999.99',
            'mao_nao_dominante_t1' => 'nullable|numeric|min:0|max:999.99',
            'mao_nao_dominante_t2' => 'nullable|numeric|min:0|max:999.99',
            'mao_nao_dominante_t3' => 'nullable|numeric|min:0|max:999.99',
            'mao_nao_dominante_media' => 'nullable|numeric|min:0|max:999.99',

            'classificacao' => 'nullable|string|max:255',
            'assimetria_percentual' => 'nullable|numeric|min:0|max:999.99',
            'conclusao' => 'nullable|string',
            'conduta' => 'nullable|string',
            'nome_avaliador' => 'nullable|string|max:255',
            'crefito_crm' => 'nullable|string|max:255',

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

        $model = Dinamometro::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.dinamometro.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(Dinamometro $dinamometro): Response
    {
        $this->authorizeTeamAccess($dinamometro);

        $dinamometro->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/Dinamometro/Show', [
            'questionnaire' => $dinamometro->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($dinamometro, 'assinatura_paciente', 'dinamometro'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(Dinamometro $dinamometro): Response
    {
        $this->authorizeTeamAccess($dinamometro);

        $dinamometro->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/Dinamometro/Edit', [
            'questionnaire' => $dinamometro->makeHidden(self::SIGNATURE_FIELDS),
            'assinaturaPacienteUrl' => $this->signatureUrl($dinamometro, 'assinatura_paciente', 'dinamometro'),
        ]);
    }

    public function update(Request $request, Dinamometro $dinamometro)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($dinamometro);

        \App\Support\BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, $this->rules()));
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($dinamometro->pedido_medico) {
                Storage::disk('private')->delete($dinamometro->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($dinamometro, $request, self::SIGNATURE_FIELDS, $validated);

        $request->validate($this->attachmentRules());

        $dinamometro->update($this->withPriority($request, $validated));

        $this->storeAttachments($dinamometro, $request);

        return redirect()->route('questionnaires.dinamometro.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(Dinamometro $dinamometro)
    {
        $this->authorizeTeamAccess($dinamometro);

        if ($dinamometro->pedido_medico) {
            Storage::disk('private')->delete($dinamometro->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($dinamometro->{$field});
        }

        $dinamometro->delete();

        return redirect()->route('questionnaires.dinamometro.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
