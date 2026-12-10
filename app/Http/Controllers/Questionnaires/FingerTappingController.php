<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\FingerTapping;
use App\Support\BoolCoerce;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FingerTappingController extends Controller
{
    use HandlesAttachments, RestrictsQuestionnaireByTeam, HandlesSignatureUploads;

    private const SIGNATURE_FIELDS = ['assinatura_paciente'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = FingerTapping::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo', 'rg_ou_cpf'], ['nome_completo', 'rg_ou_cpf', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        $questionnaires->through(fn ($q) => $this->withListSignatureUrl($q, 'finger-tapping'));

        return Inertia::render('Questionnaires/FingerTapping/Index', [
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
        return Inertia::render('Questionnaires/FingerTapping/Create');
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
            'mao_avaliada' => 'nullable|in:Direita,Esquerda,Bilateral',
            'movimentos_rapidos' => 'required|boolean',
            'bradicinesia' => 'required|boolean',
            'bradicinesia_lados' => 'nullable|array|max:2',
            'bradicinesia_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'reducao_progressiva' => 'required|boolean',
            'reducao_lados' => 'nullable|array|max:2',
            'reducao_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'irregularidade_ritmo' => 'required|boolean',
            'irregularidade_lados' => 'nullable|array|max:2',
            'irregularidade_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'interrupcao' => 'required|boolean',
            'interrupcao_lados' => 'nullable|array|max:2',
            'interrupcao_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'tempo_direito_segundos' => 'nullable|integer|min:0|max:3600',
            'tempo_esquerdo_segundos' => 'nullable|integer|min:0|max:3600',
            'alteracoes' => 'nullable|array|max:5',
            'alteracoes.*' => ['string', 'distinct', Rule::in(['interrupcao_espontanea', 'reducao_velocidade', 'reducao_amplitude', 'incapacidade', 'completou_tempo'])],
            'nome_avaliador' => 'nullable|string|max:255',
            'cid' => 'nullable|string|max:255',
            'comentario' => 'nullable|string',
            'pedido_medico' => 'nullable|file|image|max:10240',
        ] + $this->signatureRules(self::SIGNATURE_FIELDS);
    }

    private function normalizeAnswers(array $validated): array
    {
        $validated['bradicinesia_lados'] = ($validated['bradicinesia'] ?? null) ? (($validated['bradicinesia_lados'] ?? null) ?? []) : [];
        $validated['reducao_lados'] = ($validated['reducao_progressiva'] ?? null) ? (($validated['reducao_lados'] ?? null) ?? []) : [];
        $validated['irregularidade_lados'] = ($validated['irregularidade_ritmo'] ?? null) ? (($validated['irregularidade_lados'] ?? null) ?? []) : [];
        $validated['interrupcao_lados'] = ($validated['interrupcao'] ?? null) ? (($validated['interrupcao_lados'] ?? null) ?? []) : [];
        $validated['tempo_direito_segundos'] = ($validated['interrupcao'] ?? null) ? (($validated['tempo_direito_segundos'] ?? null) ?? null) : null;
        $validated['tempo_esquerdo_segundos'] = ($validated['interrupcao'] ?? null) ? (($validated['tempo_esquerdo_segundos'] ?? null) ?? null) : null;
        $validated['alteracoes'] = ($validated['alteracoes'] ?? null) ?? [];
        unset($validated['anexos']);

        return $validated;
    }

    public function store(Request $request)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, array_merge($this->rules(), $this->attachmentRules())));
        $validated = $this->normalizeAnswers($validated);
        $validated['team_id'] = $this->currentTeam($request)->id;
        $validated['created_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        }

        $this->applySignatureFields(null, $request, self::SIGNATURE_FIELDS, $validated);

        $model = FingerTapping::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.finger-tapping.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(FingerTapping $fingerTapping): Response
    {
        $this->authorizeTeamAccess($fingerTapping);

        $fingerTapping->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/FingerTapping/Show', [
            'questionnaire' => $fingerTapping->makeHidden(self::SIGNATURE_FIELDS),
            'pedidoMedicoUrl' => $fingerTapping->pedido_medico
                ? route('pedidos-medicos.show', ['type' => 'finger-tapping', 'id' => $fingerTapping->id])
                : null,
            'assinaturaPacienteUrl' => $this->signatureUrl($fingerTapping, 'assinatura_paciente', 'finger-tapping'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(FingerTapping $fingerTapping): Response
    {
        $this->authorizeTeamAccess($fingerTapping);

        $fingerTapping->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/FingerTapping/Edit', [
            'questionnaire' => $fingerTapping->makeHidden(self::SIGNATURE_FIELDS),
            'pedidoMedicoUrl' => $fingerTapping->pedido_medico ? route('pedidos-medicos.show', ['type' => 'finger-tapping', 'id' => $fingerTapping->id]) : null,
            'assinaturaPacienteUrl' => $this->signatureUrl($fingerTapping, 'assinatura_paciente', 'finger-tapping'),
        ]);
    }

    public function update(Request $request, FingerTapping $fingerTapping)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($fingerTapping);

        BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, array_merge($this->rules(), $this->attachmentRules())));
        $validated = $this->normalizeAnswers($validated);
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($fingerTapping->pedido_medico) {
                Storage::disk('private')->delete($fingerTapping->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($fingerTapping, $request, self::SIGNATURE_FIELDS, $validated);

        $fingerTapping->update($this->withPriority($request, $validated));

        $this->storeAttachments($fingerTapping, $request);

        return redirect()->route('questionnaires.finger-tapping.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(FingerTapping $fingerTapping)
    {
        $this->authorizeTeamAccess($fingerTapping);

        if ($fingerTapping->pedido_medico) {
            Storage::disk('private')->delete($fingerTapping->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($fingerTapping->{$field});
        }

        $fingerTapping->delete();

        return redirect()->route('questionnaires.finger-tapping.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
