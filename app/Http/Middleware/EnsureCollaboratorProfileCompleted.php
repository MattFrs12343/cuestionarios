<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCollaboratorProfileCompleted
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->isCollaborator() || ! $user->must_complete_profile) {
            return $next($request);
        }

        if ($request->routeIs('collaborator.setup', 'collaborator.setup.store', 'logout')) {
            return $next($request);
        }

        return redirect()->route('collaborator.setup');
    }
}
