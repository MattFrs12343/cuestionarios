<?php

namespace Tests\Feature;

use App\Models\Team;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class QuestionnairePersistenceWithDraftTest extends TestCase
{
    use RefreshDatabase;

    private int $activeTeamId;

    private function actor(string $role, Team ...$teams): User
    {
        $user = User::factory()->create(['is_super_admin' => $role === 'superadmin']);
        $user->assignRole(Role::firstOrCreate(['name' => $role]));
        $user->teams()->attach(array_map(fn ($team) => $team->id, $teams));

        return $user;
    }

    private function active(User $user, Team $team): static
    {
        $this->activeTeamId = $team->id;
        return $this->actingAs($user)->withSession(['current_team_id' => $team->id, 'team_selection_confirmed' => true]);
    }

    private function submitDraft(array $changes = [])
    {
        return $this->postJson(route('questionnaires.drafts.store'), array_replace([
            'team_id' => $this->activeTeamId, 'revision' => 0, 'module' => 'barre', 'mode' => 'create', 'questionnaire_id' => 0,
            'client_updated_at' => '2026-12-10T12:00:00.900Z',
            'data' => ['nome_completo' => 'SINTETICO'],
        ], $changes));
    }

    public function test_lifecycle_matrix_for_every_active_module(): void
    {
        Storage::fake('private');
        $team = Team::factory()->create();
        $admin = $this->actor('superadmin', $team);
        $this->active($admin, $team);
        $failures = [];
        foreach (config('questionnaires.types') as $type) {
            $slug = $type['slug'];
            $model = $type['model'];
            $name = $type['name_field'];
            $data = [
                $name => 'TESTE ANTES', 'data_nascimento' => '1980-01-01',
                'data_exame' => '2026-12-10', 'sexo' => 'Feminino', 'rg' => '100AB',
                'rg_ou_cpf' => '100AB', 'solicitante' => 'TESTE', 'clinica' => 'TESTE',
                'priority' => '1', 'expected_team_id' => $team->id, 'tipo_exame' => 'EEG', 'nome_profissional_pedido' => 'TESTE',
                'nome_tecnico_medico_exame' => 'TESTE', 'momento_exame' => 'O PACIENTE FICOU CALMO',
                'tipos_exame' => ['MSD'], 'sustenta_60_segundos' => 'true',
                'queda_progressiva' => 'false', 'tremor_oscilacao' => 'false',
                'assimetria' => 'false', 'interrupcao' => 'false',
            ];
            if ($slug === 'dinamometria-mmii') {
                $data['modelo_conclusao'] = 'Pequena diferença interlateral, sem assimetria expressiva pelo critério adotado.';
            }
            if (in_array($slug, ['finger-tapping', 'mingazzini'], true)) {
                $case = (require __DIR__.'/../Fixtures/motor_maneuvers.php')[str_replace('-', '_', $slug)][0];
                $data = array_replace($data, $case['payload']);
            }
            try {
                $this->get(route("questionnaires.$slug.create"))->assertOk();
                $this->submitDraft(['module' => $slug, 'data' => [$name => $data[$name]]])->assertCreated();
                $this->assertSame(0, $model::query()->count());
                $this->post(route("questionnaires.$slug.store"), $data + ['pedido_medico' => UploadedFile::fake()->image('audit.png')])
                    ->assertSessionHasNoErrors()->assertRedirect();
                $record = $model::query()->where($name, 'TESTE ANTES')->sole();
                $this->assertSame($team->id, (int) $record->team_id);
                $this->assertTrue($record->priority);
                if ($slug === 'dinamometria-mmii') {
                    $this->assertSame($data['modelo_conclusao'], $record->modelo_conclusao);
                }
                $this->get(route("questionnaires.$slug.index", ['priority' => 1, 'directory' => 1]))
                    ->assertOk()->assertInertia(fn ($page) => $page->where('questionnaires.total', 1)
                        ->where('questionnaires.data.0.priority', true)->etc());
                $document = $record->rg_ou_cpf ?? $record->rg;
                $birthDate = $record->getRawOriginal('data_nascimento');
                $medicalRequest = $record->pedido_medico;
                $this->get(route("questionnaires.$slug.edit", $record))->assertOk();
                $this->submitDraft(['module' => $slug, 'mode' => 'edit', 'questionnaire_id' => $record->id,
                    'data' => [$name => 'NEVER PERSISTED AS FINAL']])->assertCreated();
                $this->assertSame('TESTE ANTES', $record->refresh()->{$name});
                $data[$name] = 'TESTE DEPOIS';
                $data['clinica'] = 'CLINICA ALTERADA';
                $data['priority'] = '0';
                $this->post(route("questionnaires.$slug.update", $record), $data + ['_method' => 'PUT'])
                    ->assertSessionHasNoErrors()->assertRedirect();
                $this->assertSame('TESTE DEPOIS', $record->refresh()->{$name});
                $this->assertSame('CLINICA ALTERADA', $record->clinica);
                $this->assertFalse($record->priority);
                $this->get(route("questionnaires.$slug.index", ['priority' => 1]))
                    ->assertOk()->assertInertia(fn ($page) => $page->where('questionnaires.total', 0)->etc());
                $this->assertSame($team->id, (int) $record->team_id);
                $this->assertSame($document, $record->rg_ou_cpf ?? $record->rg);
                $this->assertSame($birthDate, $record->getRawOriginal('data_nascimento'));
                $this->assertSame($medicalRequest, $record->pedido_medico);
                $this->assertSame(1, $model::query()->count());
                $basic = array_intersect_key($data, array_flip([$name, 'rg', 'rg_ou_cpf', 'clinica', 'sexo', 'data_nascimento', 'data_exame', 'expected_team_id']));
                $basic[$name] = 'PRIORIDADE PARCIAL';
                $this->post(route("questionnaires.$slug.store"), $basic + ['priority' => 1])
                    ->assertSessionHasNoErrors()->assertRedirect();
                $partial = $model::query()->where($name, 'PRIORIDADE PARCIAL')->sole();
                $this->assertTrue($partial->priority);
                if ($slug === 'barre') {
                    $this->assertTrue($partial->incomplete);
                    $this->assertNull($partial->sustenta_60_segundos);
                    $this->post(route("questionnaires.$slug.update", $partial), $basic + ['priority' => 0, '_method' => 'PUT'])
                        ->assertSessionHasErrors('sustenta_60_segundos');
                }

            } catch (\Throwable $e) {
                $failures[] = "$slug: ".$e->getMessage();
            }
        }
        $this->assertSame([], $failures, implode("\n", $failures));
    }

}
