<?php

namespace Tests\Feature;

use App\Models\Team;
use App\Models\User;
use App\Models\UserModule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class QuestionnaireTeamModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_global_module_grant_cannot_leak_into_a_second_teams_catalog_or_routes(): void
    {
        $red = Team::factory()->create();
        $green = Team::factory()->create();
        $red->modules()->updateOrCreate(['module_name' => 'barre'], ['is_active' => true]);
        $green->modules()->updateOrCreate(['module_name' => 'barre'], ['is_active' => false]);
        $user = User::factory()->create();
        $user->assignRole(Role::firstOrCreate(['name' => 'tecnico']));
        $user->teams()->attach([$red->id, $green->id]);
        UserModule::create(['user_id' => $user->id, 'module_name' => 'barre', 'is_active' => true]);

        $this->assertContains('barre', $user->getAccessibleModules($red));
        $this->assertNotContains('barre', $user->getAccessibleModules($green));
        $this->actingAs($user)->withSession(['current_team_id' => $red->id, 'team_selection_confirmed' => true])
            ->get(route('questionnaires.barre.index'))->assertOk();
        $this->post(route('teams.switch', $green))->assertRedirect(route('questionnaires.index'));
        $this->get(route('questionnaires.index'))->assertOk()->assertInertia(fn ($page) =>
            $page->where('accessibleModules', fn ($modules) => ! $modules->contains('barre'))->etc());
        $this->get(route('questionnaires.barre.index'))->assertForbidden();
        $this->get(route('questionnaires.barre.create'))->assertForbidden();
    }
}
