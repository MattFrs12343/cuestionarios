<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class CollaboratorSetupController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if (! $user->isCollaborator() || ! $user->must_complete_profile) {
            return redirect()->route('questionnaires.index');
        }

        return Inertia::render('Collaborator/CompleteProfile', [
            'accessCode' => $user->access_code,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();

        if (! $user->isCollaborator() || ! $user->must_complete_profile) {
            return redirect()->route('questionnaires.index');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        if ($validated['password'] === '12345678') {
            return back()->withErrors(['password' => 'Escolha uma senha diferente da senha padrão.']);
        }

        $user->forceFill([
            'name' => $validated['name'],
            'password' => Hash::make($validated['password']),
            'must_complete_profile' => false,
            'profile_completed_at' => now(),
        ])->save();

        return redirect()->route('questionnaires.index')->with('success', 'Perfil concluído com sucesso.');
    }
}
