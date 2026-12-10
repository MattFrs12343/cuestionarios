<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCollaboratorActionAllowed
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user || ! $user->isCollaborator()) {
            return $next($request);
        }

        $routeName = (string) $request->route()?->getName();
        if (! str_starts_with($routeName, 'questionnaires.')) {
            return $next($request);
        }

        // Discarding an owned draft is separate from deleting a questionnaire.
        $action = str_starts_with($routeName, 'questionnaires.drafts.')
            ? 'edit'
            : $this->requiredAction($routeName);
        if ($action && ! $user->collaboratorAllowsAction($action)) {
            abort(403, 'Você não tem permissão para realizar esta ação.');
        }

        return $next($request);
    }

    private function requiredAction(string $routeName): ?string
    {
        return match (true) {
            str_ends_with($routeName, '.index'),
            str_ends_with($routeName, '.show'),
            str_ends_with($routeName, '.export') => 'view',
            str_ends_with($routeName, '.create'),
            str_ends_with($routeName, '.store'),
            str_ends_with($routeName, '.edit'),
            str_ends_with($routeName, '.update') => 'edit',
            str_ends_with($routeName, '.destroy') => 'delete',
            default => null,
        };
    }
}
