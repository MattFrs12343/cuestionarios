<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollaboratorPermission extends Model
{
    protected $fillable = [
        'user_id',
        'questionnaire_scope',
        'allowed_actions',
    ];

    protected function casts(): array
    {
        return [
            'allowed_actions' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
