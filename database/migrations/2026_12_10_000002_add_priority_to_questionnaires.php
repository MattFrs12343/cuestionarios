<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const TABLES = [
        'questionnaires', 'barres', 'finger_tappings', 'mingazzinis', 'electroneuromiografias',
        'electroneuromiografia_facial', 'potenciais', 'avaliacao_equilibrios', 'dinamometros',
        'dinamometria_mmiis', 'estesiometrias', 'mini_exames_mentais', 'rastreio_cognitivos',
        'tdah_adultos', 'tdah_infantis',
    ];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->boolean('priority')->default(false);
                $table->index(['team_id', 'priority']);
            });
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropIndex(['team_id', 'priority']);
                $table->dropColumn('priority');
            });
        }
    }
};
