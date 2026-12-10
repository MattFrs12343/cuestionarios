<?php

namespace App\Console\Commands;

use App\Models\QuestionnaireDraft;
use Illuminate\Console\Command;

/**
 * Elimina borradores abandonados para no acumular datos clínicos parciales
 * indefinidamente. Por defecto respeta la retención configurada (30 días).
 */
class PruneQuestionnaireDrafts extends Command
{
    protected $signature = 'drafts:prune {--days= : Días de retención (por defecto, config questionnaires.drafts.retention_days)}';

    protected $description = 'Borra los borradores de cuestionarios sin actividad reciente';

    public function handle(): int
    {
        if (! QuestionnaireDraft::storageReady()) {
            return self::SUCCESS;
        }

        $days = (int) ($this->option('days') ?: config('questionnaires.drafts.retention_days', 30));
        $days = max(1, $days);

        $deleted = QuestionnaireDraft::query()
            ->where('updated_at', '<', now()->subDays($days))
            ->delete();

        $this->info("Borradores eliminados: {$deleted} (más de {$days} días sin actividad).");

        return self::SUCCESS;
    }
}
