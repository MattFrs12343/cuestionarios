<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

class User extends Authenticatable
{
    use HasFactory, Notifiable, HasRoles;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'phone',
        'address',
        'is_active',
        'last_login_at',
        'access_code',
        'is_collaborator',
        'must_complete_profile',
        'collaborator_team_id',
        'created_by_user_id',
        'profile_completed_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'last_login_at' => 'datetime',
            'is_active' => 'boolean',
            'is_super_admin' => 'boolean',
            'is_collaborator' => 'boolean',
            'must_complete_profile' => 'boolean',
            'profile_completed_at' => 'datetime',
        ];
    }

    public function teams(): BelongsToMany
    {
        return $this->belongsToMany(Team::class);
    }

    public function collaboratorTeam(): BelongsTo
    {
        return $this->belongsTo(Team::class, 'collaborator_team_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    public function collaboratorPermission(): HasOne
    {
        return $this->hasOne(CollaboratorPermission::class);
    }

    public function collaboratorModuleAccess(): HasMany
    {
        return $this->hasMany(CollaboratorModuleAccess::class);
    }

    public function createdQuestionnaires(): HasMany
    {
        return $this->hasMany(Questionnaire::class, 'created_by');
    }

    public function editedQuestionnaires(): HasMany
    {
        return $this->hasMany(Questionnaire::class, 'updated_by');
    }

    /**
     * Check if user is administrator
     */
    public function isAdmin(): bool
    {
        return $this->hasRole('administrador');
    }

    public function isCollaborator(): bool
    {
        return (bool) $this->is_collaborator || $this->hasRole('colaborador');
    }

    public function isEncargado(): bool
    {
        return $this->hasRole('encargado');
    }

    public function managedTeams(): BelongsToMany
    {
        return $this->belongsToMany(Team::class, 'team_encargados')->withTimestamps();
    }

    public function canManageCollaborators(): bool
    {
        return $this->isSuperAdmin() || $this->isAdmin() || $this->isEncargado() || $this->managedTeams()->exists();
    }

    public function canManageCollaboratorsForTeam($team): bool
    {
        if (! $team) {
            return $this->isSuperAdmin() || $this->isAdmin();
        }

        if ($this->isSuperAdmin()) {
            return true;
        }

        if ($this->isAdmin()) {
            return $this->teams()->where('teams.id', $team->id)->exists();
        }

        if ($this->isEncargado() || $this->managedTeams()->exists()) {
            $managed = $this->managedTeams()->pluck('teams.id');
            if ($managed->isNotEmpty()) {
                return $managed->contains($team->id);
            }
            // Compatibilidad: encargados antiguos sin managed_teams asignados.
            return $this->isEncargado() && $this->teams()->where('teams.id', $team->id)->exists();
        }

        return false;
    }

    /**
     * El super-admin global ve y gestiona todo, sin restricción por equipo.
     *
     * La autoridad vive en la columna users.is_super_admin. El email de
     * bootstrap solo concede privilegios si la base NO tiene todavía ningún
     * super-admin (instalación inicial, o para no dejar el sistema sin
     * administrador si alguien queda sin ninguno): en cuanto existe uno
     * marcado, el email deja de importar.
     */
    public function isSuperAdmin(): bool
    {
        if ($this->is_super_admin) {
            return true;
        }

        if ($this->email !== config('app.super_admin_email')) {
            return false;
        }

        return ! static::query()->where('is_super_admin', true)->exists();
    }

    /**
     * Scope for active users
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Update last login timestamp
     */
    public function updateLastLogin()
    {
        $this->update(['last_login_at' => now()]);
    }

    /**
     * Relación con los módulos asignados al usuario
     */
    public function userModules(): HasMany
    {
        return $this->hasMany(UserModule::class);
    }

    /**
     * Relación con los módulos activos asignados al usuario
     */
    public function activeModules(): HasMany
    {
        return $this->hasMany(UserModule::class)->active();
    }

    /**
     * Verificar si el usuario tiene acceso a un módulo específico.
     *
     * Hay dos regímenes y son independientes:
     *
     * - administrador / técnico: no se les asigna módulo por módulo, ven todo
     *   lo que el plan de su equipo tenga habilitado (team_modules).
     * - laudador: lo que tenga asignado individualmente (user_modules) y
     *   nada más. Su decisión de módulo es la única que cuenta: el plan del
     *   equipo NO la veta, porque el plan solo siembra los valores iniciales
     *   de los usuarios nuevos (ver UserModuleProvisioner).
     *
     * Antes el acceso era la intersección de ambas capas, lo que hacía que
     * encender un módulo desde el panel no se notara si el plan del equipo no
     * lo tenía: la decisión del administrador quedaba anulada en silencio.
     */
    public function hasModuleAccess(string $moduleName, ?Team $team = null): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        if ($this->isCollaborator()) {
            return $this->collaboratorHasModuleAccess($moduleName);
        }

        if ($this->isAdmin()) {
            return $this->teamPlanGrants($moduleName, $team);
        }

        // Individual assignments are global. They cannot enable a module
        // outside the active team's plan for a user with multiple teams.
        if ($this->teams->count() > 1 && ! $this->teamPlanGrants($moduleName, $team)) {
            return false;
        }

        // Un técnico puede tener fila individual para este módulo: entonces
        // manda su fila. Sin fila, decide el plan de su equipo.
        if ($this->hasRole('tecnico')) {
            $row = $this->moduleRowFor($moduleName);

            if ($row !== null) {
                return (bool) $row->is_active;
            }

            return $this->teamPlanGrants($moduleName, $team);
        }

        // Laudador: solo su asignación individual, sin excepciones.
        return $this->activeModules()
            ->forModule($moduleName)
            ->exists();
    }

    public function collaboratorHasModuleAccess(string $moduleName): bool
    {
        $team = $this->collaboratorTeam;
        if (! $team || ! $team->hasModuleEnabled($moduleName)) {
            return false;
        }

        $permission = $this->relationLoaded('collaboratorPermission')
            ? $this->collaboratorPermission
            : $this->collaboratorPermission()->first();

        if (! $permission) {
            return false;
        }

        if ($permission->questionnaire_scope === 'all') {
            return true;
        }

        $modules = $this->relationLoaded('collaboratorModuleAccess')
            ? $this->collaboratorModuleAccess->pluck('module_name')->all()
            : $this->collaboratorModuleAccess()->pluck('module_name')->all();

        return in_array($moduleName, $modules, true);
    }

    public function collaboratorAllowsAction(string $action): bool
    {
        if (! $this->isCollaborator()) {
            return true;
        }

        $permission = $this->relationLoaded('collaboratorPermission')
            ? $this->collaboratorPermission
            : $this->collaboratorPermission()->first();

        if (! $permission) {
            return false;
        }

        $actions = $permission->allowed_actions ?? [];

        return in_array($action, $actions, true);
    }

    public function canQuestionnaire(string $action): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        if ($this->isCollaborator()) {
            $mapped = $action === 'create' ? 'edit' : $action;
            return $this->collaboratorAllowsAction($mapped);
        }

        return match ($action) {
            'view' => $this->can('view questionnaires'),
            'edit' => $this->can('edit questionnaires'),
            'delete' => $this->can('delete questionnaires'),
            'create' => $this->can('create questionnaires'),
            default => false,
        };
    }

    /**
     * Fila de asignación individual para este módulo, exista o no (lo que
     * importa es si el administrador llegó a decidir sobre él).
     */
    private function moduleRowFor(string $moduleName): ?UserModule
    {
        return $this->userModules->firstWhere('module_name', $moduleName);
    }

    /**
     * ¿El plan del equipo habilita este módulo para esta persona?
     */
    private function teamPlanGrants(string $moduleName, ?Team $team): bool
    {
        $team ??= $this->teams->first();

        return $team !== null
            && $this->teams->contains('id', $team->id)
            && $team->hasModuleEnabled($moduleName);
    }

    /**
     * Módulos que el administrador tiene asignados a esta persona. Es la lista
     * autoritativa para un laudador, en el orden del catálogo (config) y sin
     * claves huérfanas que ya no correspondan a ningún cuestionario.
     */
    public function assignedModuleNames(): array
    {
        $catalog = array_keys(config('questionnaires.types'));

        $assigned = $this->activeModules()->pluck('module_name')->all();

        return array_values(array_intersect($catalog, $assigned));
    }

    /**
     * Obtener los nombres de los módulos a los que tiene acceso el usuario.
     * Ver hasModuleAccess() para la diferencia entre admin/técnico y laudador.
     */
    public function getAccessibleModules(?Team $team = null): array
    {
        if ($this->isSuperAdmin()) {
            return array_keys(config('questionnaires.types'));
        }

        if ($this->isCollaborator()) {
            $team = $this->collaboratorTeam;
            if (! $team) {
                return [];
            }

            $teamModules = collect($team->activeModuleNames());
            $permission = $this->relationLoaded('collaboratorPermission')
                ? $this->collaboratorPermission
                : $this->collaboratorPermission()->first();

            if (! $permission) {
                return [];
            }

            if ($permission->questionnaire_scope === 'selected') {
                $allowed = $this->relationLoaded('collaboratorModuleAccess')
                    ? $this->collaboratorModuleAccess->pluck('module_name')->all()
                    : $this->collaboratorModuleAccess()->pluck('module_name')->all();
                $teamModules = $teamModules->intersect($allowed);
            }

            $catalog = array_keys(config('questionnaires.types'));

            return collect($catalog)->intersect($teamModules)->values()->all();
        }

        if ($this->isAdmin()) {
            return $this->teamPlanModules($team);
        }

        $catalog = array_keys(config('questionnaires.types'));
        $multipleTeams = $this->teams->count() > 1;
        if ($multipleTeams) {
            $catalog = array_intersect($catalog, $this->teamPlanModules($team));
        }

        if ($this->hasRole('tecnico')) {
            $team ??= $this->teams->first();
            $inTeam = $team !== null && $this->teams->contains('id', $team->id);
            $plan = $inTeam ? $team->activeModuleNames() : [];

            $rows = $this->userModules
                ->keyBy('module_name');

            // Módulo por módulo: donde el administrador dejó una fila individual
            // manda esa fila; donde no la dejó, sigue mandando el plan del
            // equipo. Así el panel nunca muestra un interruptor que no haga nada.
            return collect($catalog)
                ->filter(function (string $moduleName) use ($rows, $plan) {
                    $row = $rows->get($moduleName);

                    if ($row !== null) {
                        return (bool) $row->is_active;
                    }

                    return in_array($moduleName, $plan, true);
                })
                ->values()
                ->all();
        }

        return array_values(array_intersect($catalog, $this->assignedModuleNames()));
    }

    /**
     * Módulos que el plan del equipo de esta persona tiene habilitados.
     *
     * @return array<int, string>
     */
    private function teamPlanModules(?Team $team): array
    {
        $team ??= $this->teams->first();

        if (! $team || ! $this->teams->contains('id', $team->id)) {
            return [];
        }

        return collect($team->activeModuleNames())->values()->all();
    }

    /**
     * Verificar si el usuario puede ser asignado a módulos (LAUDADOR o TECNICO)
     */
    public function canBeAssignedModules(): bool
    {
        return $this->hasAnyRole(['laudador', 'tecnico']);
    }
}
