<?php

namespace App\Http\Middleware;

use App\Models\QuestionnaireDraft;
use Closure;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureQuestionnaireDraftsAvailable
{
    public function handle(Request $request, Closure $next): Response
    {
        if (QuestionnaireDraft::available()) {
            try {
                return $next($request);
            } catch (QueryException) {
                // The browser keeps its local copy while database access is unavailable.
            }
        }

        return response()->json(['message' => 'Rascunhos indisponíveis temporariamente.'], 503);
    }
}
