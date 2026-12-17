<?php

namespace App\Support;

use App\Models\Epley;
use App\Models\Raimiste;
use App\Models\User;
use App\Models\Wartenberg;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuestionnaireTrash
{
    public const ENTRIES = 'questionnaire_trash_entries';

    public static function types(): array
    {
        return config('questionnaires.types') + [
            'epley' => ['model' => Epley::class, 'name_field' => 'nome_completo', 'label' => 'Epley'],
            'raimiste' => ['model' => Raimiste::class, 'name_field' => 'nome_completo', 'label' => 'Raimiste'],
            'wartenberg' => ['model' => Wartenberg::class, 'name_field' => 'nome_completo', 'label' => 'Wartenberg'],
        ];
    }

    public static function delete(Model $questionnaire, Request $request): void
    {
        $actor = $request->user();
        $validated = $request->validate([
            'deletion_reason' => ['nullable', 'string', 'max:255'],
        ]);
        $reason = trim($validated['deletion_reason'] ?? '');

        $types = static::types();
        $key = collect($types)->search(fn (array $definition) => $definition['model'] === $questionnaire::class);
        abort_if($key === false, 404);

        DB::transaction(function () use ($questionnaire, $actor, $key, $types, $reason) {
            $record = $questionnaire->newQuery()->where('team_id', $questionnaire->team_id)
                ->lockForUpdate()->findOrFail($questionnaire->getKey());

            abort_unless($record->delete(), 409);

            DB::table(self::ENTRIES)->insert([
                'team_id' => $record->team_id,
                'questionnaire_type' => $key,
                'questionnaire_id' => $record->getKey(),
                'patient_name' => $record->getAttribute($types[$key]['name_field']),
                'deleted_by' => $actor->getKey(),
                'deletion_reason' => $reason === '' ? null : $reason,
                'deleted_by_name' => $actor->name,
                'deleted_at' => $record->deleted_at,
            ]);
        });
    }

    public static function restore(int $entryId, int $teamId, User $actor): void
    {
        DB::transaction(function () use ($entryId, $teamId, $actor) {
            $entries = DB::table(self::ENTRIES)->where('team_id', $teamId)->where('id', $entryId);
            $entry = $entries->lockForUpdate()->first();
            abort_unless($entry, 404);

            if ($entry->restored_at !== null) {
                return;
            }

            $model = static::types()[$entry->questionnaire_type]['model'] ?? null;
            abort_unless($model, 404);

            $record = $model::onlyTrashed()->where('team_id', $teamId)
                ->lockForUpdate()->findOrFail($entry->questionnaire_id);
            abort_unless($record->restore(), 409);

            $entries->update([
                'restored_by' => $actor->getKey(),
                'restored_by_name' => $actor->name,
                'restored_at' => now(),
            ]);
        });
    }
}
