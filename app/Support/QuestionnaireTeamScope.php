<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class QuestionnaireTeamScope
{
    public static function authorize(Request $request, $recordTeamId): void
    {
        $team = $request->attributes->get('currentTeam');
        abort_unless($team && $recordTeamId && (int) $team->id === (int) $recordTeamId, 403);
    }

    public static function validateExpectedTeam(Request $request): void
    {
        $expected = $request->input('expected_team_id');

        if ($expected !== null && (string) $request->attributes->get('currentTeam')?->id !== (string) $expected) {
            if ($request->isMethod('get')) {
                abort(409, 'A equipe ativa mudou. Atualize a página.');
            }

            throw ValidationException::withMessages([
                'expected_team_id' => 'A equipe ativa mudou. Volte à equipe deste formulário para continuar.',
            ]);
        }
    }
}
