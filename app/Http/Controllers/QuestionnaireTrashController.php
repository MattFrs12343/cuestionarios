<?php

namespace App\Http\Controllers;

use App\Models\Team;
use App\Support\QuestionnaireTeamScope;
use App\Support\QuestionnaireTrash;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class QuestionnaireTrashController extends Controller
{
    public function index(Request $request): Response
    {
        $team = $this->managedTeam($request);
        $history = $request->boolean('restored');
        $types = QuestionnaireTrash::types();

        $entries = DB::table(QuestionnaireTrash::ENTRIES)->where('team_id', $team->id);
        if ($history) {
            $entries->whereNotNull('restored_at')->orderByDesc('restored_at');
        } else {
            $entries->whereNull('restored_at');
        }

        $entries = $entries->orderByDesc('id')->paginate(25)->withQueryString()
            ->through(function ($entry) use ($types) {
                $entry->label = $types[$entry->questionnaire_type]['label'] ?? $entry->questionnaire_type;
                return $entry;
            });

        return Inertia::render('Questionnaires/Trash', [
            'entries' => $entries,
            'restored' => $history,
            'team' => $team->only('id', 'name'),
        ]);
    }

    public function restore(Request $request, int $entry): RedirectResponse
    {
        $team = $this->managedTeam($request);
        QuestionnaireTeamScope::validateExpectedTeam($request);
        QuestionnaireTrash::restore($entry, $team->id, $request->user());

        return back()->with('success', 'Questionário restaurado com sucesso.');
    }

    private function managedTeam(Request $request): Team
    {
        $team = $request->attributes->get('currentTeam');
        abort_unless($team && $request->user()->canManageCollaboratorsForTeam($team), 403);

        return $team;
    }
}
