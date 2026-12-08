<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;

class CollaboratorRoleSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['encargado', 'colaborador'] as $role) {
            Role::firstOrCreate([
                'name' => $role,
                'guard_name' => 'web',
            ]);
        }
    }
}
