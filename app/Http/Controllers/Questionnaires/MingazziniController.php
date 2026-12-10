<?php

namespace App\Http\Controllers\Questionnaires;

use App\Http\Controllers\Controller;
use App\Models\Mingazzini;
use App\Support\BoolCoerce;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MingazziniController extends Controller
{
    use HandlesAttachments, RestrictsQuestionnaireByTeam, HandlesSignatureUploads;

    private const SIGNATURE_FIELDS = ['assinatura_paciente'];

    public function index(Request $request): Response
    {
        $user = $request->user();
        $team = $this->currentTeam($request);

        $query = Mingazzini::with(['team', 'creator', 'editor'])->where('team_id', $team->id);

        $this->applyIndexFilters($query, $request, ['nome_completo', 'rg_ou_cpf'], ['nome_completo', 'rg_ou_cpf', 'clinica', 'data_exame', 'created_at']);

        $questionnaires = $query->paginate($request->boolean('directory') ? 100 : 15);

        $questionnaires->through(fn ($q) => $this->withListSignatureUrl($q, 'mingazzini'));

        return Inertia::render('Questionnaires/Mingazzini/Index', [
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
        return Inertia::render('Questionnaires/Mingazzini/Create');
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
            'mmii_membro_avaliado' => 'nullable|in:Direita,Esquerda,Bilateral',
            'mmii_sustenta_posicao' => 'nullable|boolean',
            'mmii_queda' => 'nullable|boolean',
            'mmii_queda_lados' => 'nullable|array|max:2',
            'mmii_queda_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'mmii_tremor' => 'nullable|boolean',
            'mmii_tremor_lados' => 'nullable|array|max:2',
            'mmii_tremor_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'mmii_assimetria' => 'nullable|boolean',
            'mmii_assimetria_lado' => 'nullable|in:Direita,Esquerda',
            'mmii_interrupcao' => 'nullable|boolean',
            'mmii_interrupcao_lados' => 'nullable|array|max:2',
            'mmii_interrupcao_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'mmii_tempo_direito_segundos' => 'nullable|integer|min:0|max:3600',
            'mmii_tempo_esquerdo_segundos' => 'nullable|integer|min:0|max:3600',
            'mmii_alteracoes' => 'nullable|array|max:10',
            'mmii_alteracoes.*' => ['string', 'distinct', Rule::in(['queda_progressiva_direita', 'queda_progressiva_esquerda', 'queda_subita_direita', 'queda_subita_esquerda', 'fadiga_direita', 'fadiga_esquerda', 'tremor', 'dor', 'incapacidade', 'sem_alteracoes'])],
            'mmss_sustenta_posicao' => 'nullable|boolean',
            'mmss_queda_pronacao' => 'nullable|boolean',
            'mmss_queda_lados' => 'nullable|array|max:2',
            'mmss_queda_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'mmss_tremor' => 'nullable|boolean',
            'mmss_tremor_lados' => 'nullable|array|max:2',
            'mmss_tremor_lados.*' => ['string', 'distinct', Rule::in(['Direita', 'Esquerda'])],
            'mmss_assimetria' => 'nullable|boolean',
            'mmss_assimetria_lado' => 'nullable|in:Direita,Esquerda,Bilateral',
            'mmss_desconforto' => 'nullable|boolean',
            'observacoes' => 'nullable|string|max:5000',
            'mmss_tempo_direito_segundos' => 'nullable|integer|min:0|max:3600',
            'mmss_tempo_esquerdo_segundos' => 'nullable|integer|min:0|max:3600',
            'nome_avaliador' => 'nullable|string|max:255',
            'cid' => 'nullable|string|max:255',
            'comentario' => 'nullable|string',
            'pedido_medico' => 'nullable|file|image|max:10240',
        ] + $this->signatureRules(self::SIGNATURE_FIELDS);
    }

    /**
     * MMII e MMSS podem ser avaliados de forma independente (ex.: só membros
     * inferiores). Por isso cada bloco deve ser respondido por completo ou
     * deixado totalmente em branco, e ao menos um dos dois precisa ser
     * avaliado.
     */
    private function assertGroupCompleteness(array $validated): void
    {
        $groups = [
            'mmii_sustenta_posicao' => ['mmii_sustenta_posicao', 'mmii_queda', 'mmii_tremor', 'mmii_assimetria', 'mmii_interrupcao'],
            'mmss_sustenta_posicao' => ['mmss_sustenta_posicao', 'mmss_queda_pronacao', 'mmss_tremor', 'mmss_assimetria', 'mmss_desconforto'],
        ];

        $answeredCounts = [];

        foreach ($groups as $anchorField => $fields) {
            $answered = count(array_filter($fields, fn ($field) => ($validated[$field] ?? null) !== null));
            $answeredCounts[$anchorField] = $answered;

            if ($answered > 0 && $answered < count($fields)) {
                throw ValidationException::withMessages([$anchorField => 'Responda todas as perguntas deste bloco ou deixe-o totalmente em branco se não foi avaliado.']);
            }
        }

        if (array_sum($answeredCounts) === 0) {
            throw ValidationException::withMessages(['mmii_sustenta_posicao' => 'É necessário avaliar ao menos um bloco: membros inferiores (MMII) ou membros superiores (MMSS).']);
        }
    }

    private function normalizeAnswers(array $validated): array
    {
        foreach (['mmii', 'mmss'] as $group) {
            if (array_filter($validated, fn ($value, $field) => str_starts_with($field, $group.'_') && $value !== null && $value !== [], ARRAY_FILTER_USE_BOTH) !== []) {
                continue;
            }
            foreach (array_keys($this->rules()) as $field) {
                if (str_starts_with($field, $group.'_') && ! str_ends_with($field, '.*')) {
                    $validated[$field] = null;
                }
            }
        }

        $validated['mmii_queda_lados'] = ($validated['mmii_queda'] ?? null) ? ($validated['mmii_queda_lados'] ?? []) : [];
        $validated['mmii_tremor_lados'] = ($validated['mmii_tremor'] ?? null) ? ($validated['mmii_tremor_lados'] ?? []) : [];
        $validated['mmii_assimetria_lado'] = ($validated['mmii_assimetria'] ?? null) ? ($validated['mmii_assimetria_lado'] ?? null) : null;
        $validated['mmii_interrupcao_lados'] = ($validated['mmii_interrupcao'] ?? null) ? ($validated['mmii_interrupcao_lados'] ?? []) : [];
        $validated['mmii_tempo_direito_segundos'] = ($validated['mmii_interrupcao'] ?? null) ? ($validated['mmii_tempo_direito_segundos'] ?? null) : null;
        $validated['mmii_tempo_esquerdo_segundos'] = ($validated['mmii_interrupcao'] ?? null) ? ($validated['mmii_tempo_esquerdo_segundos'] ?? null) : null;
        $validated['mmii_alteracoes'] = ($validated['mmii_alteracoes'] ?? null) ?? [];
        if (in_array('sem_alteracoes', $validated['mmii_alteracoes'], true) && (count($validated['mmii_alteracoes']) > 1 || ! ($validated['mmii_sustenta_posicao'] ?? null) || ($validated['mmii_queda'] ?? null) || ($validated['mmii_tremor'] ?? null) || ($validated['mmii_assimetria'] ?? null) || $validated['mmii_interrupcao'])) {
            throw ValidationException::withMessages(['mmii_alteracoes' => 'A opção sem alterações não pode ser combinada com outras alterações.']);
        }
        $validated['mmss_queda_lados'] = ($validated['mmss_queda_pronacao'] ?? null) ? ($validated['mmss_queda_lados'] ?? []) : [];
        $validated['mmss_tremor_lados'] = ($validated['mmss_tremor'] ?? null) ? ($validated['mmss_tremor_lados'] ?? []) : [];
        $validated['mmss_assimetria_lado'] = ($validated['mmss_assimetria'] ?? null) ? ($validated['mmss_assimetria_lado'] ?? null) : null;
        $validated['observacoes'] = ($validated['mmss_desconforto'] ?? null) ? ($validated['observacoes'] ?? null) : null;
        unset($validated['anexos']);

        return $validated;
    }

    public function store(Request $request)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, array_merge($this->rules(), $this->attachmentRules())));
        if ($request->boolean('priority') && ! $request->boolean('priority_complete')) {
            try {
                $this->assertGroupCompleteness($validated);
            } catch (ValidationException) {
                $request->attributes->set('questionnaire_incomplete', true);
            }
        } else {
            $this->assertGroupCompleteness($validated);
        }
        $validated = $this->normalizeAnswers($validated);
        $validated['team_id'] = $this->currentTeam($request)->id;
        $validated['created_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        }

        $this->applySignatureFields(null, $request, self::SIGNATURE_FIELDS, $validated);

        $model = Mingazzini::create($this->withPriority($request, $validated));

        $this->storeAttachments($model, $request);

        return redirect()->route('questionnaires.mingazzini.index')
            ->with('success', 'Questionário criado com sucesso!');
    }

    public function show(Mingazzini $mingazzini): Response
    {
        $this->authorizeTeamAccess($mingazzini);

        $mingazzini->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/Mingazzini/Show', [
            'questionnaire' => $mingazzini->makeHidden(self::SIGNATURE_FIELDS),
            'pedidoMedicoUrl' => $mingazzini->pedido_medico
                ? route('pedidos-medicos.show', ['type' => 'mingazzini', 'id' => $mingazzini->id])
                : null,
            'assinaturaPacienteUrl' => $this->signatureUrl($mingazzini, 'assinatura_paciente', 'mingazzini'),
            'can' => [
                'edit' => auth()->user()->can('edit questionnaires'),
                'delete' => auth()->user()->can('delete questionnaires'),
            ],
        ]);
    }

    public function edit(Mingazzini $mingazzini): Response
    {
        $this->authorizeTeamAccess($mingazzini);

        $mingazzini->load(['team', 'creator', 'editor', 'attachments']);

        return Inertia::render('Questionnaires/Mingazzini/Edit', [
            'questionnaire' => $mingazzini->makeHidden(self::SIGNATURE_FIELDS),
            'pedidoMedicoUrl' => $mingazzini->pedido_medico ? route('pedidos-medicos.show', ['type' => 'mingazzini', 'id' => $mingazzini->id]) : null,
            'assinaturaPacienteUrl' => $this->signatureUrl($mingazzini, 'assinatura_paciente', 'mingazzini'),
        ]);
    }

    public function update(Request $request, Mingazzini $mingazzini)
    {
        \App\Support\QuestionnaireTeamScope::validateExpectedTeam($request);
        $request->validate(['priority' => ['nullable', 'boolean']]);
        $this->authorizeTeamAccess($mingazzini);

        BoolCoerce::apply($request);

        $validated = $request->validate(\App\Support\PriorityCompletion::rules($request, array_merge($this->rules(), $this->attachmentRules())));
        if ($request->boolean('priority') && ! $request->boolean('priority_complete')) {
            try {
                $this->assertGroupCompleteness($validated);
            } catch (ValidationException) {
                $request->attributes->set('questionnaire_incomplete', true);
            }
        } else {
            $this->assertGroupCompleteness($validated);
        }
        $validated = $this->normalizeAnswers($validated);
        $validated['updated_by'] = auth()->id();

        if ($request->hasFile('pedido_medico')) {
            if ($mingazzini->pedido_medico) {
                Storage::disk('private')->delete($mingazzini->pedido_medico);
            }
            $validated['pedido_medico'] = $request->file('pedido_medico')->store('medical_requests', 'private');
        } else {
            unset($validated['pedido_medico']);
        }

        $this->applySignatureFields($mingazzini, $request, self::SIGNATURE_FIELDS, $validated);

        $mingazzini->update($this->withPriority($request, $validated));

        $this->storeAttachments($mingazzini, $request);

        return redirect()->route('questionnaires.mingazzini.index')
            ->with('success', 'Questionário atualizado com sucesso!');
    }

    public function destroy(Mingazzini $mingazzini)
    {
        $this->authorizeTeamAccess($mingazzini);

        if ($mingazzini->pedido_medico) {
            Storage::disk('private')->delete($mingazzini->pedido_medico);
        }

        foreach (self::SIGNATURE_FIELDS as $field) {
            $this->deleteStoredSignature($mingazzini->{$field});
        }

        $mingazzini->delete();

        return redirect()->route('questionnaires.mingazzini.index')
            ->with('success', 'Questionário excluído com sucesso!');
    }
}
