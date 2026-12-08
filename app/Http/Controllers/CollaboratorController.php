<?php

namespace App\Http\Controllers;

use App\Models\Team;
use App\Models\User;
use App\Services\CollaboratorAccessService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CollaboratorController extends Controller
{
    public function __construct(private CollaboratorAccessService $service)
    {
    }

    public function index(Request $request): Response
    {
        $manager = $request->user();
        $teams = $this->manageableTeams($manager);
        $teamIds = $teams->pluck('id')->all();

        $selectedTeamId = $request->integer('team_id');
        if ($selectedTeamId && ! in_array($selectedTeamId, $teamIds, true)) {
            $selectedTeamId = null;
        }
        if (! $selectedTeamId && ! $manager->isSuperAdmin()) {
            $selectedTeamId = $teams->first()?->id;
        }

        $collaborators = User::query()
            ->with(['collaboratorTeam', 'collaboratorPermission', 'collaboratorModuleAccess', 'creator'])
            ->where('is_collaborator', true)
            ->whereIn('collaborator_team_id', $teamIds)
            ->when($selectedTeamId, fn ($q) => $q->where('collaborator_team_id', $selectedTeamId))
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('access_code', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('created_at')
            ->paginate(15)
            ->withQueryString();

        $modulesByTeam = [];
        foreach ($teams as $team) {
            $modulesByTeam[$team->id] = collect($team->activeModuleNames())
                ->map(fn ($name) => [
                    'name' => $name,
                    'label' => config("questionnaires.types.{$name}.label", $name),
                ])->values()->all();
        }

        return Inertia::render('Collaborators/Index', [
            'collaborators' => $collaborators,
            'teams' => $teams->map(fn ($t) => ['id' => $t->id, 'name' => $t->name])->values(),
            'modulesByTeam' => $modulesByTeam,
            'filters' => [
                'search' => $request->search,
                'team_id' => $selectedTeamId,
            ],
            'can' => [
                'chooseTeam' => $manager->isSuperAdmin() || $teams->count() > 1,
            ],
            'generated' => session('generated_collaborator'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $manager = $request->user();
        $teams = $this->manageableTeams($manager);
        $teamIds = $teams->pluck('id')->all();

        $validated = $request->validate([
            'team_id' => ['required', 'integer', Rule::in($teamIds)],
            'questionnaire_scope' => ['required', Rule::in(['all', 'selected'])],
            'modules' => ['nullable', 'array'],
            'modules.*' => ['string'],
            'allowed_actions' => ['required', 'array', 'min:1'],
            'allowed_actions.*' => [Rule::in(['view', 'edit', 'delete'])],
        ]);

        $team = $teams->firstWhere('id', (int) $validated['team_id']);
        $this->validateModulesForTeam($team, $validated['questionnaire_scope'], $validated['modules'] ?? []);

        $result = $this->service->create($manager, $team, $validated);

        return redirect()->route('collaborators.index', ['team_id' => $team->id])
            ->with('generated_collaborator', [
                'access_code' => $result['access_code'],
                'password' => $result['password'],
                'team_name' => $team->name,
            ])
            ->with('success', 'Colaborador criado com sucesso.');
    }

    public function update(Request $request, User $collaborator): RedirectResponse
    {
        $manager = $request->user();
        $this->authorizeCollaboratorAccess($manager, $collaborator);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'questionnaire_scope' => ['required', Rule::in(['all', 'selected'])],
            'modules' => ['nullable', 'array'],
            'modules.*' => ['string'],
            'allowed_actions' => ['required', 'array', 'min:1'],
            'allowed_actions.*' => [Rule::in(['view', 'edit', 'delete'])],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $team = $collaborator->collaboratorTeam;
        $this->validateModulesForTeam($team, $validated['questionnaire_scope'], $validated['modules'] ?? []);

        $this->service->update($collaborator, $validated);

        return redirect()->route('collaborators.index', ['team_id' => $collaborator->collaborator_team_id])
            ->with('success', 'Colaborador atualizado com sucesso.');
    }

    public function toggleStatus(Request $request, User $collaborator): RedirectResponse
    {
        $manager = $request->user();
        $this->authorizeCollaboratorAccess($manager, $collaborator);

        $collaborator->update(['is_active' => ! $collaborator->is_active]);

        return back()->with('success', $collaborator->is_active ? 'Colaborador ativado.' : 'Colaborador desativado.');
    }

    public function resetPassword(Request $request, User $collaborator): RedirectResponse
    {
        $manager = $request->user();
        $this->authorizeCollaboratorAccess($manager, $collaborator);

        $password = $this->service->resetPassword($collaborator);

        return back()->with('generated_collaborator', [
            'access_code' => $collaborator->access_code,
            'password' => $password,
            'team_name' => $collaborator->collaboratorTeam?->name,
            'reset' => true,
        ])->with('success', 'Senha redefinida com sucesso.');
    }

    public function destroy(Request $request, User $collaborator): RedirectResponse
    {
        $manager = $request->user();
        $this->authorizeCollaboratorAccess($manager, $collaborator);

        $teamId = $collaborator->collaborator_team_id;
        $collaborator->delete();

        return redirect()->route('collaborators.index', ['team_id' => $teamId])
            ->with('success', 'Colaborador excluído com sucesso.');
    }

    private function manageableTeams(User $manager)
    {
        if ($manager->isSuperAdmin()) {
            return Team::orderBy('name')->get();
        }

        // Encargados gestionan solo los equipos para los que fueron asignados.
        if ($manager->isEncargado() && ! $manager->isAdmin()) {
            $teams = $manager->managedTeams()->orderBy('name')->get();
            if ($teams->isNotEmpty()) {
                return $teams;
            }
        }

        return $manager->teams()->orderBy('name')->get();
    }

    private function authorizeCollaboratorAccess(User $manager, User $collaborator): void
    {
        if (! $collaborator->is_collaborator) {
            abort(404);
        }

        $teamIds = $this->manageableTeams($manager)->pluck('id')->all();
        if (! in_array($collaborator->collaborator_team_id, $teamIds, true)) {
            abort(403, 'Você não tem permissão para gerenciar este colaborador.');
        }
    }

    private function validateModulesForTeam(?Team $team, string $scope, array $modules): void
    {
        if ($scope !== 'selected' || ! $team) {
            return;
        }

        $allowed = $team->activeModuleNames();
        $invalid = collect($modules)->reject(fn ($m) => in_array($m, $allowed, true))->values();
        if ($invalid->isNotEmpty()) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'modules' => 'Alguns módulos selecionados não pertencem a esta equipe.',
            ]);
        }
    }
}
