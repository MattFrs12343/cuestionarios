<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLES = [
        'avaliacao_equilibrios', 'barres', 'dinamometria_mmiis', 'dinamometros',
        'electroneuromiografia_facial', 'electroneuromiografias', 'epleys',
        'estesiometrias', 'finger_tappings', 'mingazzinis', 'mini_exames_mentais',
        'potenciais', 'questionnaires', 'raimistes', 'rastreio_cognitivos',
        'tdah_adultos', 'tdah_infantis', 'wartenbergs',
    ];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            if (Schema::hasColumn($name, 'deleted_at')) {
                continue;
            }

            Schema::table($name, function (Blueprint $table) {
                $table->softDeletes();
            });
        }

        Schema::create('questionnaire_trash_entries', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('team_id');
            $table->string('questionnaire_type', 64);
            $table->unsignedBigInteger('questionnaire_id');
            $table->string('patient_name')->nullable();
            $table->unsignedBigInteger('deleted_by');
            $table->string('deleted_by_name');
            $table->timestamp('deleted_at');
            $table->unsignedBigInteger('restored_by')->nullable();
            $table->string('restored_by_name')->nullable();
            $table->timestamp('restored_at')->nullable();
            $table->index(['team_id', 'restored_at', 'id']);
        });
    }

    public function down(): void
    {
        if (DB::table('questionnaire_trash_entries')->exists()) {
            throw new RuntimeException('Rolling back would remove questionnaire deletion history.');
        }

        Schema::drop('questionnaire_trash_entries');

        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropSoftDeletes();
            });
        }
    }
};
