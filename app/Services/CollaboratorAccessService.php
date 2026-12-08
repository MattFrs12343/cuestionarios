<?php

namespace App\Services;

use App\Models\CollaboratorModuleAccess;
use App\Models\CollaboratorPermission;
use App\Models\Team;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class CollaboratorAccessService
{
    public const DEFAULT_PASSWORD = '12345678';

    public function teamPrefix(Team $team): string
    {
        $name = mb_strtolower($team->name);

        return match (true) {
            str_contains($name, 'rojo') || str_contains($name, 'vermelh') => 'R',
            str_contains($name, 'verde') => 'V',
            str_contains($name, 'marron') || str_contains($name, 'marrom') || str_contains($name, 'cinza') => 'MC',
            default => strtoupper(mb_substr(preg_replace('/[^A-Za-z]/', '', $team->name), 0, 2) ?: 'T'),
        };
    }

    public function generateAccessCode(Team $team): string
    {
        $prefix = $this->teamPrefix($team);

        for ($i = 0; $i < 50; $i++) {
            $number = str_pad((string) random_int(0, 9999), 4, '0', STR_PAD_LEFT);
            $code = $prefix.'-'.$number;

            $exists = User::where('access_code', $code)->exists();
            if (! $exists) {
                return $code;
            }
        }

        throw ValidationException::withMessages([
            'code' => 'Não foi possível gerar um código único. Tente novamente.',
        ]);
    }

    public function create(User $manager, Team $team, array $data): array
    {
        $accessCode = $this->generateAccessCode($team);
        $password = self::DEFAULT_PASSWORD;

        $user = DB::transaction(function () use ($manager, $team, $data, $accessCode, $password) {
            $user = User::create([
                'name' => 'Pendente',
                'email' => $this->syntheticEmail($accessCode),
                'password' => Hash::make($password),
                'is_active' => true,
                'is_collaborator' => true,
                'must_complete_profile' => true,
                'access_code' => $accessCode,
                'collaborator_team_id' => $team->id,
                'created_by_user_id' => $manager->id,
            ]);

            $user->syncRoles(['colaborador']);

            $permission = CollaboratorPermission::create([
                'user_id' => $user->id,
                'questionnaire_scope' => $data['questionnaire_scope'] ?? 'all',
                'allowed_actions' => array_values($data['allowed_actions'] ?? ['view']),
            ]);

            $this->syncModules($user, $permission->questionnaire_scope, $data['modules'] ?? []);

            return $user;
        });

        return [
            'user' => $user,
            'access_code' => $accessCode,
            'password' => $password,
        ];
    }

    public function update(User $collaborator, array $data): void
    {
        DB::transaction(function () use ($collaborator, $data) {
            $collaborator->forceFill([
                'name' => $data['name'] ?? $collaborator->name,
                'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : $collaborator->is_active,
            ])->save();

            $permission = $collaborator->collaboratorPermission()->firstOrCreate(
                ['user_id' => $collaborator->id],
                ['questionnaire_scope' => 'all', 'allowed_actions' => ['view']]
            );

            $permission->update([
                'questionnaire_scope' => $data['questionnaire_scope'] ?? $permission->questionnaire_scope,
                'allowed_actions' => array_values($data['allowed_actions'] ?? $permission->allowed_actions ?? ['view']),
            ]);

            $this->syncModules($collaborator, $permission->questionnaire_scope, $data['modules'] ?? []);
        });
    }

    public function resetPassword(User $collaborator): string
    {
        $password = self::DEFAULT_PASSWORD;
        $collaborator->forceFill([
            'password' => Hash::make($password),
            'must_complete_profile' => true,
        ])->save();

        return $password;
    }

    public function syncModules(User $collaborator, string $scope, array $modules): void
    {
        $collaborator->collaboratorModuleAccess()->delete();

        if ($scope !== 'selected') {
            return;
        }

        $valid = array_keys(config('questionnaires.types'));
        $modules = collect($modules)->filter(fn ($m) => in_array($m, $valid, true))->unique()->values();

        foreach ($modules as $module) {
            CollaboratorModuleAccess::create([
                'user_id' => $collaborator->id,
                'module_name' => $module,
            ]);
        }
    }

    private function syntheticEmail(string $accessCode): string
    {
        $slug = strtolower(str_replace('-', '', $accessCode));
        return $slug.'@colaboradores.local';
    }
}
