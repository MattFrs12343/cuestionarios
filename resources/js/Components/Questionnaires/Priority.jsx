import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';

export function useQuestionnaireTeam() {
    const { currentTeam } = usePage().props;
    const [teamId] = useState(currentTeam?.id);
    return teamId;
}

export function PriorityField({ checked, onChange, complete, onComplete, error }) {
    return <div className="my-4 py-2">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={Boolean(checked)} onChange={event => onChange(event.target.checked)}
                className="rounded border-gray-300 text-red-700 focus:ring-red-600" />
            Marcar como prioritário
        </label>
        {checked && onComplete && <label className="ml-4 inline-flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(complete)} onChange={event => onComplete(event.target.checked)} />
            Concluir avaliação
        </label>}
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    </div>;
}

export function PriorityBadge({ priority, incomplete }) {
    return priority ? <span className="inline-flex items-center rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
        {incomplete ? 'Prioritário · Incompleto' : 'Prioritário'}
    </span> : null;
}

export function QuestionnairePriorityIndicator() {
    const { questionnaire } = usePage().props;
    return <PriorityBadge priority={questionnaire?.priority} incomplete={questionnaire?.incomplete} />;
}

export function PriorityFilter() {
    const { url } = usePage();
    const [path, query] = url.split('?');
    const params = new URLSearchParams(query);
    const active = params.get('priority') === '1';
    params.delete('page');
    if (active) params.delete('priority');
    else params.set('priority', '1');

    return <Link href={path + (params.size ? '?' + params.toString() : '')} preserveScroll
        aria-pressed={active} role="button"
        className={'mx-4 my-2 inline-flex min-h-11 items-center rounded-md border px-3 text-sm font-medium ' +
            (active ? 'border-red-300 bg-red-100 text-red-800 dark:border-red-800 dark:bg-red-950 dark:text-red-200' : 'border-gray-300 dark:border-zinc-600')}>
        {active ? 'Prioritários · mostrar todos' : 'Somente prioritários'}
    </Link>;
}
