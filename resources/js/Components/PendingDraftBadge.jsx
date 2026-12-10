import { Link, usePage } from '@inertiajs/react';
import usePendingQuestionnaireDrafts from '@/Hooks/usePendingQuestionnaireDrafts';

/**
 * Aviso de borrador pendiente dentro del listado de cada módulo.
 *
 * Se muestra solo en la página índice del cuestionario
 * (/questionnaires/{slug}), no en Create/Edit (ahí ya aparece el banner de
 * restauración) ni en el panel principal (ahí está la sección completa).
 */
export default function PendingDraftBadge() {
    const { url, props } = usePage();
    const { drafts } = usePendingQuestionnaireDrafts(props.pendingDrafts);
    const pathname = (url || '/').split('?')[0];
    const match = pathname.match(/^\/questionnaires\/([^/]+)\/?$/);

    if (!match || !drafts.length) return null;

    const slug = match[1];
    const draft = drafts.find((item) => item.module === slug);

    if (!draft) return null;

    return (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-900/25 dark:text-slate-100">
            <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-2">
                <p className="min-w-0">
                    <span className="font-semibold">Rascunho pendente</span>
                    {draft.patient_name ? `: ${draft.patient_name}` : ''}
                    {Number(draft.progress) > 0 ? ` · ${draft.progress}% preenchido` : ''}
                    {draft.step_label ? ` · parou em "${draft.step_label}"` : ''}
                </p>
                <Link
                    href={draft.resume_url}
                    className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-lg bg-slate-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600"
                >
                    Continuar
                </Link>
            </div>
        </div>
    );
}
