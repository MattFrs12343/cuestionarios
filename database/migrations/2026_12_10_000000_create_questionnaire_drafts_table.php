<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Borradores de cuestionarios por usuario y equipo.
 *
 * Es una tabla aditiva: no modifica ninguna tabla existente. Guarda el estado
 * parcial de un formulario para que el usuario pueda continuar donde se quedó
 * aunque recargue la página, cierre el navegador o cambie de dispositivo.
 *
 * `questionnaire_id` vale 0 en los borradores de creación para que el índice
 * único funcione igual en SQLite y MySQL (donde varios NULL no colisionan de
 * la misma forma).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('questionnaire_drafts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('team_id')->constrained()->cascadeOnDelete();
            $table->string('module', 64);
            $table->string('mode', 16)->default('create');
            $table->unsignedBigInteger('questionnaire_id')->default(0);
            $table->string('patient_name')->nullable();
            $table->unsignedTinyInteger('progress')->default(0);
            $table->string('step', 120)->nullable();
            $table->string('step_label', 180)->nullable();
            $table->json('data');
            $table->json('files_meta')->nullable();
            $table->timestamp('client_updated_at')->nullable();
            $table->timestamps();

            $table->unique(
                ['user_id', 'team_id', 'module', 'mode', 'questionnaire_id'],
                'questionnaire_drafts_unique'
            );
            $table->index(['user_id', 'team_id', 'updated_at'], 'questionnaire_drafts_user_team_updated');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('questionnaire_drafts');
    }
};
