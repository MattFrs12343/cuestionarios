<?php

namespace App\Http\Controllers;

use App\Models\QuestionnaireDraft;
use App\Models\Team;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\Rule;

/**
 * Borradores de progreso de los cuestionarios.
 *
 * Cada usuario solo puede leer/escribir sus propios borradores, siempre dentro
 * del equipo activo y de los módulos que tiene habilitados. No se guardan
 * archivos: los anexos se vuelven a adjuntar al guardar el cuestionario real.
 */
class QuestionnaireDraftController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $team = $this->currentTeam($request);
        if (! $team) {
            return response()->json(['drafts' => []]);
        }

        $filters = $request->validate([
            'team_id' => ['sometimes', 'integer', 'min:1'],
            'module' => ['sometimes', 'string', 'max:64'],
            'mode' => ['sometimes', Rule::in(['create', 'edit'])],
            'questionnaire_id' => ['sometimes', 'integer', 'min:0'],
        ]);
        $this->assertActiveTeam($team, $filters['team_id'] ?? null);

        $user = $request->user();
        $modules = collect(config('questionnaires.types'))
            ->only($user->getAccessibleModules($team))->pluck('slug');

        $query = QuestionnaireDraft::query()
            ->where('user_id', $user->id)
            ->where('team_id', $team->id)
            ->whereIn('module', $modules)
            ->where(array_intersect_key($filters, array_flip(['module', 'mode', 'questionnaire_id'])));

        $exact = isset($filters['module'], $filters['mode'], $filters['questionnaire_id']);
        if ($exact && $request->boolean('include_data')) {
            $draft = $query->first();
            if ($draft && ! $draft->discarded_at) {
                $this->assertDraftRecord($draft, $team);
            }

            return response()->json([
                'drafts' => $draft && ! $draft->discarded_at ? [$this->withData($draft)] : [],
                'revision' => $draft?->revision ?? 0,
                'discarded_at' => $draft?->discarded_at?->toIso8601String(),
            ]);
        }

        $drafts = $query->forActiveQuestionnaires()->whereNull('discarded_at')->orderByDesc('updated_at')->limit(50)->get();

        return response()->json(['drafts' => $drafts->map(fn ($draft) => $this->summary($draft))]);
    }

    public function show(Request $request, QuestionnaireDraft $draft): JsonResponse
    {
        $team = $this->authorizeDraft($request, $draft);
        abort_if($draft->discarded_at, 404);
        $this->assertDraftRecord($draft, $team);

        return response()->json(['draft' => $this->withData($draft)]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $team = $this->currentTeam($request);
        abort_if(! $team, 403, 'Você não tem nenhuma equipe atribuída.');

        $maxBytes = max(1, (int) config('questionnaires.drafts.max_payload_kb', 1024)) * 1024;
        abort_if(strlen($request->getContent()) > $maxBytes, 422, 'O rascunho é muito grande.');
        abort_if($request->allFiles() !== [], 422, 'O rascunho não aceita arquivos.');

        $types = config('questionnaires.types');
        $validated = $request->validate([
            'team_id' => ['required', 'integer', 'min:1'],
            'module' => ['required', 'string', 'max:64', Rule::in(array_column($types, 'slug'))],
            'mode' => ['required', Rule::in(['create', 'edit'])],
            'questionnaire_id' => ['nullable', 'integer', 'min:0'],
            'revision' => ['required', 'integer', 'min:0', 'max:9007199254740991'],
            'data' => ['required', 'array'],
            'files_meta' => ['nullable', 'array:anexos,pedido_medico,assinatura_paciente'],
            'files_meta.anexos' => ['sometimes', 'integer', 'min:0', 'max:5'],
            'files_meta.pedido_medico' => ['sometimes', 'boolean'],
            'files_meta.assinatura_paciente' => ['sometimes', 'boolean'],
            'progress' => ['nullable', 'integer', 'min:0', 'max:100'],
            'step' => ['nullable', 'string', 'max:120'],
            'step_label' => ['nullable', 'string', 'max:180'],
            'client_updated_at' => ['nullable', 'date'],
            'record_updated_at' => ['nullable', 'date', 'max:40'],
        ]);

        $this->assertActiveTeam($team, $validated['team_id']);
        $type = $this->findType($validated['module']);
        abort_unless(in_array($type['key'], $user->getAccessibleModules($team), true), 403);

        $mode = $validated['mode'];
        $questionnaireId = $mode === 'edit' ? (int) ($validated['questionnaire_id'] ?? 0) : 0;
        if ($mode === 'edit') {
            abort_if($questionnaireId <= 0, 422, 'Questionário inválido para o rascunho.');
            $this->assertRecordBelongsToTeam($type, $questionnaireId, $team);
        }

        $identity = [
            'user_id' => $user->id,
            'team_id' => $team->id,
            'module' => $validated['module'],
            'mode' => $mode,
            'questionnaire_id' => $questionnaireId,
        ];
        $data = $this->formFields($validated['data']);
        abort_if($data === [], 422, 'Não há campos de formulário para salvar.');

        $revision = (int) $validated['revision'];
        $now = now();
        $clientUpdatedAt = isset($validated['client_updated_at'])
            ? Carbon::parse($validated['client_updated_at'])->setTimezone(config('app.timezone'))
            : $now;
        $attributes = [
            'patient_name' => $this->patientName($data),
            'progress' => (int) ($validated['progress'] ?? 0),
            'step' => $validated['step'] ?? null,
            'step_label' => $validated['step_label'] ?? null,
            'data' => json_encode($data, JSON_THROW_ON_ERROR),
            'files_meta' => isset($validated['files_meta']) ? json_encode($validated['files_meta'], JSON_THROW_ON_ERROR) : null,
            'revision' => $revision + 1,
            'discarded_at' => null,
            'client_updated_at' => $clientUpdatedAt,
            'record_updated_at' => $validated['record_updated_at'] ?? null,
            'updated_at' => $now,
        ];

        $query = QuestionnaireDraft::query()->where($identity);
        // The unique key and conditional update are checked by the database.
        $written = $revision === 0
            ? QuestionnaireDraft::query()->insertOrIgnore($identity + $attributes + ['created_at' => $now])
            : (clone $query)->where('revision', $revision)->update($attributes);

        $draft = $query->first();
        if (! $written || ! $draft || $draft->revision !== $revision + 1) {
            return $this->conflict($draft);
        }

        return response()->json(['draft' => $this->summary($draft)], $revision === 0 ? 201 : 200);
    }

    public function destroy(Request $request, QuestionnaireDraft $draft): JsonResponse
    {
        $team = $this->authorizeDraft($request, $draft);
        $validated = $request->validate([
            'team_id' => ['required', 'integer', 'min:1'],
            'revision' => ['required', 'integer', 'min:1', 'max:9007199254740991'],
        ]);
        $this->assertActiveTeam($team, $validated['team_id']);

        // Keep the version with no patient data so a delayed save cannot recreate the draft.
        $now = now();
        $discarded = QuestionnaireDraft::query()->whereKey($draft->id)
            ->where('revision', $validated['revision'])->whereNull('discarded_at')->update([
                'data' => '{}',
                'files_meta' => null,
                'patient_name' => null,
                'progress' => 0,
                'step' => null,
                'step_label' => null,
                'client_updated_at' => null,
                'record_updated_at' => null,
                'discarded_at' => $now,
                'revision' => (int) $validated['revision'] + 1,
            ]);

        return $discarded
            ? response()->json(['ok' => true, 'revision' => (int) $validated['revision'] + 1, 'discarded_at' => $now->toISOString()])
            : $this->conflict($draft->fresh());
    }

    private function authorizeDraft(Request $request, QuestionnaireDraft $draft): Team
    {
        $team = $this->currentTeam($request);
        $user = $request->user();
        abort_unless($team && $draft->user_id === (int) $user->id && $draft->team_id === (int) $team->id, 403);
        $type = $this->findType($draft->module);
        abort_unless($type && in_array($type['key'], $user->getAccessibleModules($team), true), 403);

        return $team;
    }

    private function assertActiveTeam(Team $team, $teamId): void
    {
        abort_if($teamId !== null && (int) $teamId !== (int) $team->id, 409, 'A equipe ativa mudou.');
    }

    private function assertDraftRecord(QuestionnaireDraft $draft, Team $team): void
    {
        if ($draft->mode === 'edit') {
            $this->assertRecordBelongsToTeam($this->findType($draft->module), $draft->questionnaire_id, $team);
        }
    }

    private function conflict(?QuestionnaireDraft $draft): JsonResponse
    {
        return response()->json([
            'message' => 'Este rascunho mudou em outra sessão.',
            'revision' => $draft?->revision ?? 0,
            'discarded_at' => $draft?->discarded_at?->toIso8601String(),
            'draft' => $draft && ! $draft->discarded_at ? $this->withData($draft) : null,
        ], 409);
    }

    private function withData(QuestionnaireDraft $draft): array
    {
        return $this->summary($draft) + ['data' => $draft->data, 'files_meta' => $draft->files_meta];
    }

    private function formFields(array $data): array
    {
        $fields = [];
        foreach ($data as $key => $value) {
            if (in_array($key, ['anexos', 'pedido_medico', 'team_id', 'expected_team_id', '_method', '__proto__', 'constructor', 'prototype'], true)) {
                continue;
            }
            if (is_string($value) && preg_match('/^(data:|blob:)/i', $value)) {
                $drawing = is_string($key) && ($key === 'assinatura_paciente' || str_starts_with($key, 'desenho_'));
                if (! $drawing || strlen($value) > 32768 || ! preg_match('#^data:image/(png|jpeg);base64,[a-z0-9+/=]+$#iD', $value)) {
                    continue;
                }
            }

            $fields[$key] = is_array($value) ? $this->formFields($value) : $value;
        }

        return array_is_list($data) ? array_values($fields) : $fields;
    }

    private function currentTeam(Request $request): ?Team
    {
        return $request->attributes->get('currentTeam');
    }

    /**
     * @return array{key: string, label: string, model: class-string}|null
     */
    private function findType(string $slug): ?array
    {
        foreach (config('questionnaires.types') as $key => $type) {
            if (($type['slug'] ?? $key) === $slug) {
                return [
                    'key' => $key,
                    'label' => $type['label'] ?? $slug,
                    'model' => $type['model'],
                ];
            }
        }

        return null;
    }

    private function assertRecordBelongsToTeam(array $type, int $id, Team $team): void
    {
        $model = $type['model']::find($id);

        abort_if(! $model, 404);
        abort_unless(
            auth()->user()?->isSuperAdmin() || (int) $model->team_id === (int) $team->id,
            403
        );
    }

    private function patientName(array $data): ?string
    {
        foreach (['nome_completo', 'nome', 'name', 'paciente'] as $field) {
            $value = $data[$field] ?? null;

            if (is_string($value) && trim($value) !== '') {
                return mb_substr(trim($value), 0, 255);
            }
        }

        return null;
    }

    private function summary(QuestionnaireDraft $draft): array
    {
        $type = $this->findType($draft->module);
        $editRoute = "questionnaires.{$draft->module}.edit";
        $createRoute = "questionnaires.{$draft->module}.create";

        $resumeUrl = route('questionnaires.index');

        if ($draft->mode === 'edit' && Route::has($editRoute)) {
            $resumeUrl = route($editRoute, $draft->questionnaire_id);
        } elseif (Route::has($createRoute)) {
            $resumeUrl = route($createRoute);
        }

        return [
            'id' => $draft->id,
            'revision' => $draft->revision,
            'client_updated_at' => $draft->client_updated_at?->toIso8601String(),
            'record_updated_at' => $draft->record_updated_at,
            'key' => $type['key'] ?? $draft->module,
            'module' => $draft->module,
            'label' => $type['label'] ?? $draft->module,
            'mode' => $draft->mode,
            'questionnaire_id' => $draft->questionnaire_id,
            'patient_name' => $draft->patient_name,
            'progress' => $draft->progress,
            'step' => $draft->step,
            'step_label' => $draft->step_label,
            'updated_at' => $draft->updated_at?->toIso8601String(),
            'resume_url' => $resumeUrl,
        ];
    }
}
