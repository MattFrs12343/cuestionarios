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

    private const OPTIONAL_ANSWERS = [
        'barres' => ['sustenta_60_segundos', 'queda_progressiva', 'tremor_oscilacao', 'assimetria', 'interrupcao'],
        'finger_tappings' => ['movimentos_rapidos', 'bradicinesia', 'reducao_progressiva', 'irregularidade_ritmo', 'interrupcao'],
    ];

    public function up(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->boolean('incomplete')->default(false);
                foreach (self::OPTIONAL_ANSWERS[$table->getTable()] ?? [] as $field) {
                    $table->boolean($field)->nullable()->change();
                }
            });
        }
    }

    public function down(): void
    {
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropColumn('incomplete');
            });
        }
    }
};
