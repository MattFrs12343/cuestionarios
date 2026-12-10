import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import QuestionnaireTypeIcon from '@/Components/QuestionnaireTypeIcon';
import usePendingQuestionnaireDrafts from '@/Hooks/usePendingQuestionnaireDrafts';
import { discardStoredDraft, draftStorageKey, removeStoredDraft, workingDraftKey } from '@/Utils/questionnaireDraftStorage';

function formatSavedAt(value) {
    if (!value) return null;
    try {
        return new Date(value).toLocaleString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    } catch {
        return null;
    }
}

/**
 * Lista de borradores pendientes del usuario en el equipo actual.
 * Se muestra en el panel principal, arriba de la lista de pacientes.
 */
export default function PendingDraftsPanel({ drafts: serverDrafts = [] }) {
    const [discarding, setDiscarding] = useState(null);
    const [discardError, setDiscardError] = useState('');
    const { auth, currentTeam } = usePage().props;
    const { drafts, refreshLocal } = usePendingQuestionnaireDrafts(serverDrafts);

    if (!drafts.length) return null;

    const discard = async (draft) => {
        if (!window.confirm('Descartar este rascunho? O progresso salvo será perdido.')) return;

        if (draft.localOnly) {
            removeStoredDraft(draft.id);
            removeStoredDraft(workingDraftKey(draft.id));
            refreshLocal();
            return;
        }

        setDiscarding(draft.id);
        setDiscardError('');
        try {
            const { data } = await window.axios.delete(route('questionnaires.drafts.destroy', draft.id), {
                data: { team_id: currentTeam.id, revision: draft.revision },
            });
            const key = draftStorageKey(auth.user.id, currentTeam.id, draft.module, draft.mode,
                draft.mode === 'edit' ? draft.questionnaire_id : null);
            discardStoredDraft(key, data.discarded_at, data.revision);
            refreshLocal();
            router.reload({ onFinish: () => setDiscarding(null) });
        } catch (error) {
            if (error.response?.status === 409) router.reload();
            setDiscardError('Não foi possível descartar o rascunho. Confira a versão atual e tente novamente.');
            setDiscarding(null);
        }
    };

    return (
        <section
            aria-labelledby="pending-drafts-title"
            className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/15"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-7">
                <div>
                    <h2 id="pending-drafts-title" className="text-lg font-semibold tracking-tight text-slate-950 dark:text-slate-50">
                        Rascunhos pendentes
                    </h2>
                    <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">
                        Continue de onde parou. O progresso fica salvo por usuário e equipe.
                    </p>
                </div>
                <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg bg-slate-200 px-2 text-xs font-semibold tabular-nums text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                    {drafts.length}
                </span>
            </div>

            {discardError && <p role="status" className="px-5 pt-3 text-sm text-slate-900 dark:text-slate-100">{discardError}</p>}
            <ul className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {drafts.map((draft) => {
                    const progress = Math.max(0, Math.min(100, Number(draft.progress) || 0));
                    const savedAt = formatSavedAt(draft.updated_at);
                    const busy = discarding === draft.id;

                    return (
                        <li key={draft.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <div className="flex min-w-0 items-start gap-3">
                                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm dark:bg-zinc-800 dark:text-slate-300">
                                    <QuestionnaireTypeIcon type={draft.key} className="h-5 w-5" />
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-950 dark:text-slate-50">
                                        {draft.label}
                                    </p>
                                    <p className="mt-0.5 truncate text-xs text-slate-800 dark:text-slate-200">
                                        {draft.patient_name || 'Paciente ainda não informado'}
                                        {draft.mode === 'edit' ? ' · editando registro existente' : ' · novo questionário'}
                                    </p>
                                    <div className="mt-2 flex items-center gap-2">
                                        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" aria-hidden="true">
                                            <div className="h-full rounded-full bg-slate-600 dark:bg-slate-400" style={{ width: `${progress}%` }} />
                                        </div>
                                        <span className="text-[11px] font-medium tabular-nums text-slate-800 dark:text-slate-200">
                                            {progress}% preenchido
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[11px] text-slate-700/80 dark:text-slate-300/80">
                                        {draft.step_label ? `Parou em "${draft.step_label}". ` : ''}
                                        {savedAt ? `Salvo em ${savedAt}.` : 'Salvo recentemente.'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <Link
                                    href={draft.resume_url}
                                    className="inline-flex min-h-10 items-center justify-center rounded-lg bg-slate-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-600"
                                >
                                    Continuar
                                </Link>
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => discard(draft)}
                                    className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white/80 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white disabled:opacity-50 dark:border-slate-700 dark:bg-zinc-800 dark:text-slate-100 dark:hover:bg-zinc-700"
                                >
                                    {busy ? 'Descartando…' : 'Descartar'}
                                </button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
