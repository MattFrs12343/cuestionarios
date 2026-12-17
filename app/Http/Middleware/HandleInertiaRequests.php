<?php

namespace App\Http\Middleware;

use App\Models\QuestionnaireDraft;
use App\Models\Team;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * share() corre en TODA request que pasa por esta clase, incluidos los
     * redirects intermedios (ej. /dashboard, que solo hace
     * redirect()->route('questionnaires.index') sin renderizar nada). Si
     * marcáramos "ya se mostró el aviso de equipo" directamente en share(),
     * ese redirect invisible consumía el flag antes de que el navegador
     * llegara a la página real — el toast quedaba siempre gastado y nunca
     * se veía. Por eso la confirmación se hace aquí, después de next(),
     * y solo si la respuesta final no es un redirect.
     */
    public function handle(Request $request, Closure $next)
    {
        $response = parent::handle($request, $next);

        if ($request->attributes->get('showTeamWelcomePending') && ! $response->isRedirect()) {
            $request->session()->put(
                'team_welcome_last_team_id',
                $request->attributes->get('currentTeam')?->id
            );
        }

        return $response;
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $currentTeam = $request->attributes->get('currentTeam');
        $draftsEnabled = $user && $currentTeam && QuestionnaireDraft::available();

        // Un usuario no-admin con más de un equipo debe elegir con cuál
        // trabajar antes de seguir navegando; se pregunta una sola vez por
        // sesión (se confirma en TeamSwitchController) para no interrumpir
        // en cada request.
        $needsTeamSelection = $user
            && ! $user->isSuperAdmin()
            && $user->teams->count() > 1
            && ! $request->session()->get('team_selection_confirmed', false);

        // Aviso breve ("estás trabajando en el equipo X") cada vez que el
        // equipo activo cambia (login, selección inicial o cambio manual).
        // Ayuda a los usuarios de varios equipos a notar de inmediato dónde
        // van a quedar guardados los cuestionarios que creen. No se muestra
        // mientras todavía falta confirmar la selección (needsTeamSelection).
        $showTeamWelcome = false;
        if ($user && $currentTeam && ! $needsTeamSelection) {
            if ($request->session()->get('team_welcome_last_team_id') !== $currentTeam->id) {
                $showTeamWelcome = true;
                $request->attributes->set('showTeamWelcomePending', true);
            }
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? $user->load(['teams', 'roles']) : null,
            ],
            'currentTeam' => $currentTeam,
            'navigation' => [
                'administration' => $user && ($user->isSuperAdmin() || $user->isAdmin()),
                'questionnaireTrash' => $user && $currentTeam && $user->canManageCollaboratorsForTeam($currentTeam),
                'manageRoles' => $user && $user->isSuperAdmin(),
                'manageCollaborators' => $user && $user->canManageCollaborators(),
            ],
            // Lo que el usuario ve de verdad. Se comparte para que el layout no
            // pueda enlazar a un módulo que la persona no tiene: el menú móvil
            // tenía fijos dos enlaces que devolvían 403 al apagarles el módulo.
            'accessibleModules' => fn () => $user
                ? $user->getAccessibleModules($currentTeam)
                : [],
            'switchableTeams' => fn () => $user
                ? ($user->isSuperAdmin() ? Team::orderBy('name')->get() : $user->teams)
                : [],
            'needsTeamSelection' => $needsTeamSelection,
            'showTeamWelcome' => $showTeamWelcome,
            'questionnaireDraftsEnabled' => $draftsEnabled,
            'pendingDrafts' => fn () => $draftsEnabled ? $this->pendingDrafts($user, $currentTeam) : [],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'generated_collaborator' => fn () => $request->session()->get('generated_collaborator'),
            ],
        ];
    }

    /**
     * Resumen de los borradores del usuario en el equipo activo, para el panel
     * principal y el aviso dentro de cada módulo. Se envían solo los datos
     * livianos: el formulario completo se pide al abrir el cuestionario.
     *
     * Va protegido con try/catch a propósito: si el código se despliega antes
     * de correr la migración, la plataforma entera no debe caerse por una
     * tabla que todavía no existe.
     */
    private function pendingDrafts(?User $user, ?Team $currentTeam): array
    {
        try {
            $types = config('questionnaires.types');
            $accessible = $user->getAccessibleModules($currentTeam);

            $modules = collect($types)->only($accessible)->map(fn ($type) => $type['slug'])->all();

            return QuestionnaireDraft::query()
                ->forActiveQuestionnaires()
                ->whereIn('module', $modules)
                ->whereNull('discarded_at')
                ->select(['id', 'module', 'mode', 'questionnaire_id', 'patient_name', 'progress', 'step', 'step_label', 'updated_at', 'revision'])
                ->where('user_id', $user->id)
                ->where('team_id', $currentTeam->id)
                ->orderByDesc('updated_at')
                ->limit(20)
                ->get()
                ->map(function (QuestionnaireDraft $draft) use ($types, $accessible) {
                    $type = null;
                    $typeKey = null;

                    foreach ($types as $candidateKey => $candidate) {
                        if (($candidate['slug'] ?? $candidateKey) === $draft->module) {
                            $type = $candidate;
                            $typeKey = $candidateKey;
                            break;
                        }
                    }

                    if (! $type || ! in_array($typeKey, $accessible, true)) {
                        return null;
                    }

                    $editRoute = "questionnaires.{$draft->module}.edit";
                    $createRoute = "questionnaires.{$draft->module}.create";
                    $resumeUrl = route('questionnaires.index');

                    if ($draft->mode === 'edit' && Route::has($editRoute)) {
                        $resumeUrl = route($editRoute, $draft->questionnaire_id);
                    } elseif (Route::has($createRoute)) {
                        $resumeUrl = route($createRoute);
                    }

                    return [
                        'id' => $draft->id,
                        'revision' => $draft->revision,
                        'key' => $typeKey,
                        'module' => $draft->module,
                        'label' => $type['label'] ?? $draft->module,
                        'mode' => $draft->mode,
                        'questionnaire_id' => $draft->questionnaire_id,
                        'patient_name' => $draft->patient_name,
                        'progress' => $draft->progress,
                        'step' => $draft->step,
                        'step_label' => $draft->step_label,
                        'updated_at' => $draft->updated_at?->toIso8601String(),
                        'resume_url' => $resumeUrl,
                    ];
                })
                ->filter()
                ->values()
                ->all();
        } catch (\Throwable $e) {
            Log::warning('No se pudieron cargar los borradores de cuestionarios: '.$e->getMessage());

            return [];
        }
    }
}
