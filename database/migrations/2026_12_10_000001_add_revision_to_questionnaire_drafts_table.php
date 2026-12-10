<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('questionnaire_drafts', function (Blueprint $table) {
            $table->unsignedBigInteger('revision')->default(1);
            $table->timestamp('discarded_at')->nullable();
            $table->string('record_updated_at', 40)->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('questionnaire_drafts', function (Blueprint $table) {
            $table->dropColumn(['revision', 'discarded_at', 'record_updated_at']);
        });
    }
};
