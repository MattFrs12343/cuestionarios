export default function DraftRestoreBanner({ draft, onRestore, onDiscard }) {
    if (!draft) return null;
    if (!draft.pendingDraft) {
        return draft.serverError || draft.localError ? <p role="status" className="mb-4 text-sm text-slate-800 dark:text-slate-200">
            {draft.localError
                ? 'O navegador não conseguiu guardar uma cópia local. Confira o salvamento antes de fechar.'
                : 'A sincronização do rascunho está indisponível. Seu formulário pode continuar sendo preenchido.'}
        </p> : null;
    }

    const restore = (local = false) => {
        if (!onRestore) {
            draft.applyDraft(local);
            return;
        }

        const values = draft.restoreDraft(local);
        if (values) onRestore(values);
    };

    const savedAt = draft.pendingDraft.savedAt
        ? new Date(draft.pendingDraft.savedAt).toLocaleString('pt-BR')
        : '';

    const hasFiles = draft.hadFiles;
    const serverNewer = draft.serverNewer;
    const progress = Number(draft.pendingDraft.progress || 0);
    const stepLabel = draft.pendingDraft.step_label || null;

    return (
        <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-900/20 dark:text-slate-100">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <p className="font-semibold">
                        Rascunho encontrado{progress > 0 ? ` — ${progress}% preenchido` : ''}
                    </p>
                    <p className="mt-1 text-xs sm:text-sm opacity-90">
                        {savedAt && `Salvo em ${savedAt}. `}
                        {stepLabel && `Você parou em "${stepLabel}". `}
                        {hasFiles && 'Arquivos/anexos não serão restaurados - será necessário anexá-los novamente.'}
                        {serverNewer && ' O questionário foi atualizado desde este rascunho. Confira os campos antes de salvar.'}
                        {draft.localAlternative && ' Há outra versão disponível. Escolha qual deseja continuar.'}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => restore()}
                        className="inline-flex items-center justify-center rounded-lg bg-slate-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 sm:text-sm"
                    >
                        {draft.localAlternative ? 'Continuar com o rascunho exibido' : 'Continuar de onde parei'}
                    </button>
                    {draft.localAlternative && <button
                        type="button"
                        onClick={() => restore(true)}
                        className="inline-flex items-center justify-center rounded-lg bg-white/80 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white sm:text-sm dark:bg-zinc-700 dark:text-slate-100"
                    >
                        Usar a versão local
                    </button>}
                    <button
                        type="button"
                        onClick={() => {
                            if (draft.localAlternative && !window.confirm('Descartar as versões de rascunho deste formulário?')) return;
                            draft.discardDraft();
                            if (onDiscard) onDiscard();
                        }}
                        className="inline-flex items-center justify-center rounded-lg bg-white/80 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white sm:text-sm dark:bg-zinc-700 dark:text-slate-100 dark:hover:bg-zinc-600"
                    >
                        Descartar
                    </button>
                </div>
            </div>
        </div>
    );
}
