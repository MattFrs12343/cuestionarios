<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureCanManageCollaborators
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || ! $user->canManageCollaborators()) {
            abort(403, 'Você não tem permissão para acessar esta seção.');
        }

        return $next($request);
    }
}
