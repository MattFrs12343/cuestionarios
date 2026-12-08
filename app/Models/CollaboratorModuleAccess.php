<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollaboratorModuleAccess extends Model
{
    protected $table = 'collaborator_module_access';

    protected $fillable = [
        'user_id',
        'module_name',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
