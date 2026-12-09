<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Storage;

class QuestionnaireSignatureController extends Controller
{
    /**
     * Whitelist de columnas servibles: evita exponer cualquier atributo del
     * modelo a través del parámetro {field} de la ruta.
     */
    private const ALLOWED_FIELDS = [
        'assinatura_paciente',
        'desenho_copia',
        'desenho_visoespacial',
        'desenho_atencao',
        'desenho_evocacao_tardia',
        'desenho_orientacao',
    ];

    /**
     * Sirve el archivo de una firma/dibujo de forma autenticada (disco
     * privado o PNG legado). Reutiliza el mapa de tipos de AttachmentController.
     */
    public function show(string $type, int $id, string $field)
    {
        abort_unless(in_array($field, self::ALLOWED_FIELDS, true), 404);

        $types = AttachmentController::types();
        abort_unless(isset($types[$type]), 404);

        $model = $types[$type]::findOrFail($id);

        $value = $model->{$field};
        abort_unless($value, 404);

        $user = auth()->user();

        if (! $user->isSuperAdmin()) {
            $hasTeamAccess = $user->isCollaborator()
                ? ((int) $user->collaborator_team_id === (int) ($model->team_id ?? 0))
                : $user->teams->contains('id', $model->team_id ?? null);

            if (! $hasTeamAccess) {
                abort(403, 'Você não tem permissão para acessar este arquivo.');
            }
        }

        if (str_starts_with($value, 'data:')) {
            $prefix = 'data:image/png;base64,';
            abort_unless(str_starts_with($value, $prefix), 404);
            $image = base64_decode(substr($value, strlen($prefix)), true);
            abort_unless($image !== false && str_starts_with($image, "\x89PNG\r\n\x1a\n"), 404);

            return response($image, 200, [
                'Content-Type' => 'image/png',
                'Cache-Control' => 'private, max-age=3600',
            ]);
        }

        abort_unless(Storage::disk('private')->exists($value), 404);

        return Storage::disk('private')->response($value, null, [
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }
}
