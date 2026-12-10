<?php

namespace Tests\Feature;

use App\Models\Barre;
use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuestionnaireActiveTeamTest extends TestCase
{
    use RefreshDatabase;

    public function test_switching_teams_scopes_lists_links_and_stale_form_requests(): void
    {
        $a = Team::factory()->create();
        $b = Team::factory()->create();
        $user = User::factory()->create(['is_super_admin' => true]);
        $first = Barre::factory()->create(['team_id' => $a->id, 'priority' => true]);
        $second = Barre::factory()->create(['team_id' => $b->id, 'priority' => true]);

        $this->actingAs($user)->withSession(['current_team_id' => $a->id, 'team_selection_confirmed' => true]);
        $index = route('questionnaires.barre.index', ['directory' => 1, 'priority' => 1]);
        $this->get($index)->assertOk()->assertInertia(fn ($page) => $page
            ->where('questionnaires.total', 1)->where('questionnaires.data.0.team_id', $a->id)->where('questionnaires.data.0.id', $first->id)->etc());
        $this->get(route('questionnaires.barre.show', $second))->assertForbidden();
        $this->post(route('teams.switch', $b))->assertRedirect(route('questionnaires.index'));
        $this->get($index)->assertOk()->assertInertia(fn ($page) => $page
            ->where('questionnaires.total', 1)->where('questionnaires.data.0.team_id', $b->id)->where('questionnaires.data.0.id', $second->id)->etc());
        $this->get(route('questionnaires.barre.show', $first))->assertForbidden();
        $this->get($index.'&expected_team_id='.$a->id)->assertConflict();
        $this->post(route('questionnaires.barre.store'), ['expected_team_id' => $a->id])
            ->assertSessionHasErrors('expected_team_id');
        $this->assertDatabaseCount('barres', 2);
    }
}
