<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Schema;

/**
 * Estado parcial de un cuestionario, guardado por usuario y equipo.
 *
 * No contiene archivos: solo los campos de texto/booleanos del formulario y
 * metadatos de cuántas fotos había. Los anexos reales viven en `attachments`
 * cuando el cuestionario se guarda definitivamente.
 */
class QuestionnaireDraft extends Model
{
    protected $fillable = [
        'user_id',
        'team_id',
        'module',
        'mode',
        'questionnaire_id',
        'patient_name',
        'progress',
        'step',
        'step_label',
        'data',
        'files_meta',
        'client_updated_at',
        'revision',
        'discarded_at',
        'record_updated_at',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'team_id' => 'integer',
        'questionnaire_id' => 'integer',
        'progress' => 'integer',
        'data' => 'array',
        'files_meta' => 'array',
        'client_updated_at' => 'datetime',
        'revision' => 'integer',
        'discarded_at' => 'datetime',
    ];

    public static function available(): bool
    {
        return config('questionnaires.drafts.enabled', true) && self::storageReady();
    }

    public static function storageReady(): bool
    {
        try {
            return Schema::hasColumn('questionnaire_drafts', 'revision');
        } catch (QueryException) {
            return false;
        }
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function team(): BelongsTo
    {
        return $this->belongsTo(Team::class);
    }
}
