<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('access_code', 20)->nullable()->unique()->after('email');
            $table->boolean('is_collaborator')->default(false)->after('is_active');
            $table->boolean('must_complete_profile')->default(false)->after('is_collaborator');
            $table->foreignId('collaborator_team_id')->nullable()->after('must_complete_profile')
                ->constrained('teams')->nullOnDelete();
            $table->foreignId('created_by_user_id')->nullable()->after('collaborator_team_id')
                ->constrained('users')->nullOnDelete();
            $table->timestamp('profile_completed_at')->nullable()->after('last_login_at');
        });

        Schema::create('collaborator_permissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('questionnaire_scope', 20)->default('all'); // all | selected
            $table->json('allowed_actions')->nullable(); // ["view","edit","delete"]
            $table->timestamps();

            $table->unique('user_id');
        });

        Schema::create('collaborator_module_access', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('module_name');
            $table->timestamps();

            $table->unique(['user_id', 'module_name']);
            $table->index('module_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('collaborator_module_access');
        Schema::dropIfExists('collaborator_permissions');

        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['collaborator_team_id']);
            $table->dropForeign(['created_by_user_id']);
            $table->dropUnique(['access_code']);
            $table->dropColumn([
                'access_code',
                'is_collaborator',
                'must_complete_profile',
                'collaborator_team_id',
                'created_by_user_id',
                'profile_completed_at',
            ]);
        });
    }
};
