import { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { questionnaireCatalog } from '@/Components/AdminShell/catalog';
import { draftStorageKey, listStoredDrafts } from '@/Utils/questionnaireDraftStorage';

export default function usePendingQuestionnaireDrafts(serverDrafts) {
    const { url, props } = usePage();
    const userId = props.auth?.user?.id;
    const teamId = props.currentTeam?.id;
    const accessible = props.accessibleModules;
    const [local, setLocal] = useState([]);
    const refreshLocal = () => setLocal(listStoredDrafts(userId, teamId));

    useEffect(() => {
        refreshLocal();
        window.addEventListener('storage', refreshLocal);
        return () => window.removeEventListener('storage', refreshLocal);
    }, [userId, teamId, url]);

    const drafts = new Map();
    const allowed = new Set(accessible || []);
    const scopedLocal = userId && teamId ? local.filter((entry) => entry.userId === userId && entry.teamId === teamId) : [];
    for (const { type, mode, recordId, payload } of scopedLocal) {
        const module = questionnaireCatalog.find((item) => item.slug === type);
        if (!module || !allowed.has(module.key)) continue;
        const routeName = `questionnaires.${type}.${mode}`;
        if (!route().has(routeName) || (mode === 'edit' && !recordId)) continue;

        const id = draftStorageKey(userId, teamId, type, mode, recordId || null);
        if (Date.parse(drafts.get(id)?.updated_at) >= Date.parse(payload.savedAt)) continue;
        drafts.set(id, {
            id, localOnly: true, module: type, mode, questionnaire_id: recordId, key: module.key,
            label: module.label, patient_name: payload.patientName || payload.data.nome_completo || payload.data.nome,
            progress: payload.progress, updated_at: payload.savedAt, step_label: payload.step_label,
            resume_url: route(routeName, mode === 'edit' ? recordId : undefined),
        });
    }
    for (const draft of serverDrafts || []) {
        const id = draftStorageKey(userId, teamId, draft.module, draft.mode, draft.questionnaire_id || null);
        drafts.set(id, draft);
    }

    return { drafts: [...drafts.values()].sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)), refreshLocal };
}
