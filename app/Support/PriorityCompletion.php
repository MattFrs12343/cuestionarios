<?php

namespace App\Support;

use Illuminate\Http\Request;

class PriorityCompletion
{
    public static function rules(Request $request, array $rules): array
    {
        if (! $request->boolean('priority') || $request->boolean('priority_complete')) {
            return $rules;
        }

        $request->attributes->set('questionnaire_incomplete', true);

        $basic = ['nome_completo', 'nome', 'rg', 'rg_ou_cpf', 'data_nascimento', 'sexo', 'data_exame', 'clinica'];
        foreach ($rules as $field => $definition) {
            if (in_array($field, $basic, true)) {
                if ($field !== 'clinica') {
                    $parts = is_array($definition) ? $definition : explode('|', $definition);
                    $rules[$field] = ['required', ...array_diff($parts, ['nullable', 'required'])];
                }
                continue;
            }

            $parts = is_array($definition) ? $definition : explode('|', $definition);
            $rules[$field] = ['nullable', ...array_values(array_filter($parts, function ($rule) {
                return ! is_string($rule) || ! preg_match('/^required(?:_|$)/', $rule);
            }))];
        }

        return $rules;
    }
}
