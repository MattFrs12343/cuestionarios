<?php

namespace Tests\Feature;

use App\Models\QuestionnaireDraft;
use App\Models\Team;
use App\Models\User;
use App\Models\UserModule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class QuestionnaireDraftTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Role::firstOrCreate(['name' => 'laudador']);
    }

    private function makeUserForTeam(Team $team, string $moduleName): User
    {
        $team->modules()->updateOrCreate(['module_name' => $moduleName], ['is_active' => true]);

        $user = User::factory()->create();
        $user->assignRole('laudador');
        $user->teams()->attach($team);

        UserModule::create([
            'user_id' => $user->id,
            'module_name' => $moduleName,
            'is_active' => true,
        ]);

        return $user;
    }

    public function test_user_can_save_and_list_own_draft(): void
    {
        $team = Team::factory()->create();
        $user = $this->makeUserForTeam($team, 'electroencefalograma');

        $this->actingAs($user)
            ->withSession(['current_team_id' => $team->id, 'team_selection_confirmed' => true])
            ->postJson(route('questionnaires.drafts.store'), [
                'module' => 'electroencefalograma',
                'team_id' => $team->id,
                'revision' => 0,
                'mode' => 'create',
                'questionnaire_id' => 0,
                'data' => ['nome_completo' => 'Maria Silva', 'clinica' => 'Centro'],
                'progress' => 35,
                'step' => 'dados',
                'step_label' => 'Dados básicos',
                'client_updated_at' => now()->toIso8601String(),
            ])
            ->assertSuccessful()
            ->assertJsonPath('draft.patient_name', 'Maria Silva')
            ->assertJsonPath('draft.progress', 35);

        $this->assertDatabaseHas('questionnaire_drafts', [
            'user_id' => $user->id,
            'team_id' => $team->id,
            'module' => 'electroencefalograma',
            'mode' => 'create',
            'questionnaire_id' => 0,
        ]);

        $this->actingAs($user)
            ->withSession(['current_team_id' => $team->id])
            ->getJson(route('questionnaires.drafts.index'))
            ->assertOk()
            ->assertJsonCount(1, 'drafts')
            ->assertJsonPath('drafts.0.patient_name', 'Maria Silva');
    }

    public function test_user_cannot_see_other_users_draft(): void
    {
        $team = Team::factory()->create();
        $owner = $this->makeUserForTeam($team, 'electroencefalograma');
        $other = $this->makeUserForTeam($team, 'electroencefalograma');

        QuestionnaireDraft::create([
            'user_id' => $owner->id,
            'team_id' => $team->id,
            'module' => 'electroencefalograma',
            'mode' => 'create',
            'questionnaire_id' => 0,
            'patient_name' => 'Paciente Privado',
            'progress' => 50,
            'data' => ['nome_completo' => 'Paciente Privado'],
            'client_updated_at' => now(),
        ]);

        $this->actingAs($other)
            ->withSession(['current_team_id' => $team->id])
            ->getJson(route('questionnaires.drafts.index'))
            ->assertOk()
            ->assertJsonCount(0, 'drafts');
    }

    public function test_user_can_delete_own_draft(): void
    {
        $team = Team::factory()->create();
        $user = $this->makeUserForTeam($team, 'electroencefalograma');

        $draft = QuestionnaireDraft::create([
            'user_id' => $user->id,
            'team_id' => $team->id,
            'module' => 'electroencefalograma',
            'mode' => 'create',
            'questionnaire_id' => 0,
            'patient_name' => 'Teste',
            'progress' => 10,
            'data' => ['nome_completo' => 'Teste'],
            'client_updated_at' => now(),
        ]);

        $this->actingAs($user)
            ->withSession(['current_team_id' => $team->id])
            ->deleteJson(route('questionnaires.drafts.destroy', $draft), ['team_id' => $team->id, 'revision' => 1])
            ->assertOk()
            ->assertJsonPath('revision', 2);

        $this->assertSame([], $draft->refresh()->data);
        $this->assertNotNull($draft->discarded_at);
        $this->assertNull($draft->patient_name);
    }

    public function test_prune_command_removes_old_drafts(): void
    {
        $team = Team::factory()->create();
        $user = $this->makeUserForTeam($team, 'electroencefalograma');

        $old = QuestionnaireDraft::create([
            'user_id' => $user->id,
            'team_id' => $team->id,
            'module' => 'electroencefalograma',
            'mode' => 'create',
            'questionnaire_id' => 0,
            'patient_name' => 'Antigo',
            'progress' => 10,
            'data' => ['nome_completo' => 'Antigo'],
            'client_updated_at' => now()->subDays(40),
        ]);
        $old->forceFill(['updated_at' => now()->subDays(40)])->save();

        $fresh = QuestionnaireDraft::create([
            'user_id' => $user->id,
            'team_id' => $team->id,
            'module' => 'barre',
            'mode' => 'create',
            'questionnaire_id' => 0,
            'patient_name' => 'Recente',
            'progress' => 10,
            'data' => ['nome_completo' => 'Recente'],
            'client_updated_at' => now(),
        ]);

        $this->artisan('drafts:prune --days=30')->assertExitCode(0);

        $this->assertDatabaseMissing('questionnaire_drafts', ['id' => $old->id]);
        $this->assertDatabaseHas('questionnaire_drafts', ['id' => $fresh->id]);
    }
    private function saveDraft(Team $team, array $overrides = [])
    {
        return $this->postJson(route('questionnaires.drafts.store'), array_replace([
            'team_id' => $team->id, 'module' => 'electroencefalograma', 'mode' => 'create', 'revision' => 0,
            'data' => ['nome_completo' => 'Paciente sintético'],
        ], $overrides));
    }

    public function test_a_stale_tab_is_rejected_after_the_active_team_changes(): void
    {
        $first = Team::factory()->create();
        $second = Team::factory()->create();
        $user = $this->makeUserForTeam($first, 'electroencefalograma');
        $user->teams()->attach($second);
        $second->modules()->updateOrCreate(['module_name' => 'electroencefalograma'], ['is_active' => true]);

        $this->actingAs($user)->withSession(['current_team_id' => $second->id, 'team_selection_confirmed' => true]);
        $this->saveDraft($first)->assertConflict();
        $this->getJson(route('questionnaires.drafts.index', ['team_id' => $first->id]))->assertConflict();
        $this->assertDatabaseCount('questionnaire_drafts', 0);
    }

    public function test_revisions_reject_concurrent_writes_and_delayed_saves_after_discard(): void
    {
        $team = Team::factory()->create();
        $this->actingAs($this->makeUserForTeam($team, 'electroencefalograma'));
        $initial = $this->saveDraft($team, ['client_updated_at' => '2026-12-10T12:00:00Z'])
            ->assertCreated()->assertJsonPath('draft.revision', 1);
        $id = $initial->json('draft.id');
        $this->saveDraft($team, ['revision' => 1, 'client_updated_at' => '2026-12-10T12:00:30Z',
            'data' => ['nome_completo' => 'Mais recente']])->assertOk()->assertJsonPath('draft.revision', 2);
        $this->saveDraft($team, ['revision' => 1])->assertConflict()
            ->assertJsonPath('draft.data.nome_completo', 'Mais recente');
        $this->deleteJson(route('questionnaires.drafts.destroy', $id), ['team_id' => $team->id, 'revision' => 1])
            ->assertConflict();
        $this->deleteJson(route('questionnaires.drafts.destroy', $id), ['team_id' => $team->id, 'revision' => 2])
            ->assertOk()->assertJsonPath('revision', 3);
        $this->saveDraft($team, ['revision' => 2])->assertConflict()->assertJsonPath('draft', null);
        $this->getJson(route('questionnaires.drafts.index', [
            'team_id' => $team->id, 'module' => 'electroencefalograma', 'mode' => 'create', 'questionnaire_id' => 0,
            'include_data' => 1,
        ]))->assertOk()->assertJsonCount(0, 'drafts')->assertJsonPath('revision', 3);
        $this->saveDraft($team, ['revision' => 3])->assertOk()->assertJsonPath('draft.revision', 4);
    }

    public function test_draft_filters_files_and_limits_the_whole_payload(): void
    {
        $team = Team::factory()->create();
        $this->actingAs($this->makeUserForTeam($team, 'electroencefalograma'));
        config(['questionnaires.drafts.max_payload_kb' => 1]);

        $this->saveDraft($team, ['files_meta' => ['other' => str_repeat('x', 1800)]])->assertUnprocessable();
        $this->saveDraft($team, ['files_meta' => ['other' => 'invalid']])->assertUnprocessable();
        $this->saveDraft($team, [
            'data' => ['nome_completo' => 'Paciente sintético', 'pedido_medico' => 'data:image/png;base64,AAAA',
                'anexos' => ['data:image/png;base64,AAAA'], 'another_image' => 'data:image/png;base64,AAAA',
                'assinatura_paciente' => 'data:image/png;base64,AAAA'],
            'files_meta' => ['anexos' => 1, 'pedido_medico' => true],
        ])->assertCreated();
        $this->assertSame(['nome_completo' => 'Paciente sintético', 'assinatura_paciente' => 'data:image/png;base64,AAAA'],
            QuestionnaireDraft::sole()->data);
    }

    public function test_disabling_drafts_disables_the_api_and_keeps_retention_available(): void
    {
        $team = Team::factory()->create();
        $this->actingAs($this->makeUserForTeam($team, 'electroencefalograma'));
        $this->saveDraft($team)->assertCreated();
        QuestionnaireDraft::sole()->forceFill(['updated_at' => now()->subDays(31)])->save();
        config(['questionnaires.drafts.enabled' => false]);

        $this->saveDraft($team)->assertStatus(503);
        $this->getJson(route('questionnaires.drafts.index'))->assertStatus(503);
        $this->get(route('questionnaires.index'))->assertOk();
        $this->artisan('drafts:prune')->assertSuccessful();
        $this->assertDatabaseCount('questionnaire_drafts', 0);
    }

    public function test_pending_migration_keeps_questionnaire_forms_available(): void
    {
        if (Schema::getConnection()->getDriverName() !== 'sqlite') {
            $this->markTestSkipped('This test changes the schema inside a SQLite transaction.');
        }

        $team = Team::factory()->create();
        $this->actingAs($this->makeUserForTeam($team, 'electroencefalograma'));
        Schema::drop('questionnaire_drafts');

        $this->get(route('questionnaires.electroencefalograma.create'))->assertOk();
        $this->saveDraft($team)->assertStatus(503);
        $this->getJson(route('questionnaires.drafts.index'))->assertStatus(503);
    }

    public function test_draft_details_and_discard_require_owner_team_and_module_access(): void
    {
        $team = Team::factory()->create();
        $otherTeam = Team::factory()->create();
        $owner = $this->makeUserForTeam($team, 'electroencefalograma');
        $otherUser = $this->makeUserForTeam($team, 'electroencefalograma');
        $owner->teams()->attach($otherTeam);

        $this->actingAs($owner)->withSession(['current_team_id' => $team->id]);
        $id = $this->saveDraft($team)->assertCreated()->json('draft.id');
        $url = route('questionnaires.drafts.show', $id);

        $this->actingAs($otherUser)->getJson($url)->assertForbidden();
        $this->deleteJson($url, ['team_id' => $team->id, 'revision' => 1])->assertForbidden();
        $this->actingAs($owner)->withSession(['current_team_id' => $otherTeam->id])->getJson($url)->assertForbidden();
        $this->deleteJson($url, ['team_id' => $otherTeam->id, 'revision' => 1])->assertForbidden();

        $owner->userModules()->where('module_name', 'electroencefalograma')->update(['is_active' => false]);
        $this->actingAs($owner->fresh())->withSession(['current_team_id' => $team->id])->getJson($url)->assertForbidden();
        $this->saveDraft($team)->assertForbidden();
    }

    public function test_collaborator_can_discard_an_owned_draft_without_questionnaire_delete_permission(): void
    {
        $team = Team::factory()->create();
        $team->modules()->updateOrCreate(['module_name' => 'electroencefalograma'], ['is_active' => true]);
        $user = User::factory()->create([
            'is_collaborator' => true, 'collaborator_team_id' => $team->id, 'must_complete_profile' => false,
        ]);
        $user->collaboratorPermission()->create(['questionnaire_scope' => 'all', 'allowed_actions' => ['view', 'edit']]);

        $this->actingAs($user);
        $id = $this->saveDraft($team)->assertCreated()->json('draft.id');
        $this->deleteJson(route('questionnaires.drafts.destroy', $id), ['team_id' => $team->id, 'revision' => 1])
            ->assertOk();
        $record = \App\Models\Questionnaire::factory()->create(['team_id' => $team->id]);
        $this->deleteJson(route('questionnaires.electroencefalograma.destroy', $record))->assertForbidden();
        $this->assertModelExists($record);
    }
}
