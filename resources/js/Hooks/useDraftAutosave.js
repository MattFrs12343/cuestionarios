import { useEffect, useMemo, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import {
    discardStoredDraft, draftStorageKey, readStoredDraft, removeStoredDraft, workingDraftKey, writeStoredDraft,
} from '@/Utils/questionnaireDraftStorage';

const FILE_FIELDS = ['anexos', 'pedido_medico', 'assinatura_paciente'];
const OMIT_FIELDS = new Set(['anexos', 'pedido_medico', 'team_id', 'expected_team_id', '_method', '__proto__', 'constructor', 'prototype']);
const KEEPALIVE_BYTES = 60 * 1024;

function clean(value, key) {
    if (value instanceof Blob) return undefined;
    if (typeof value === 'string' && /^(data:|blob:)/i.test(value)) {
        const drawing = key === 'assinatura_paciente' || key?.startsWith('desenho_');
        if (!drawing || value.length > 32768 || !/^data:image\/(png|jpeg);base64,[a-z0-9+/=]+$/i.test(value)) {
            return undefined;
        }
    }
    if (Array.isArray(value)) return value.map((item) => clean(item)).filter((item) => item !== undefined);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).flatMap(([field, entry]) => {
            if (OMIT_FIELDS.has(field)) return [];
            const cleaned = clean(entry, field);
            return cleaned === undefined ? [] : [[field, cleaned]];
        }));
    }
    return value;
}

const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

function payloadFor(data, baseline, extra, version, step) {
    const fields = clean(data) || {};
    const filesMeta = {
        anexos: Array.isArray(data?.anexos) ? Math.min(5, data.anexos.filter((file) => file instanceof Blob).length) : 0,
        pedido_medico: data?.pedido_medico instanceof Blob,
        assinatura_paciente: data?.assinatura_paciente instanceof Blob,
    };
    const keys = Object.keys(fields).filter((key) => !['assinatura_paciente', 'assinatura_paciente_remove'].includes(key));
    const changes = Object.entries(fields).filter(([field, value]) => !equal(value, baseline.fields[field]));
    const changed = keys.filter((key) => !equal(fields[key], baseline.fields[key])).length;
    const cleanedExtra = clean(extra);
    if (!changes.length && equal(cleanedExtra, baseline.extra)) return null;

    return {
        v: 1,
        savedAt: new Date().toISOString(),
        serverUpdatedAt: version || null,
        filesMeta,
        patientName: fields.nome_completo || fields.nome || null,
        data: Object.fromEntries(changes),
        extra: cleanedExtra,
        progress: keys.length ? Math.round((changed / keys.length) * 100) : 0,
        step: step?.id || null,
        step_label: step?.label || null,
    };
}

function remotePayload(remote) {
    return {
        v: 1,
        savedAt: remote.client_updated_at || remote.updated_at,
        serverUpdatedAt: remote.record_updated_at,
        filesMeta: remote.files_meta,
        data: clean(remote.data) || {},
        progress: remote.progress,
        step: remote.step,
        step_label: remote.step_label,
        revision: remote.revision,
    };
}

function recordChanged(payload, version) {
    if (!payload?.serverUpdatedAt || !version) return false;
    const saved = Date.parse(payload.serverUpdatedAt);
    const current = Date.parse(version);
    return Number.isFinite(saved) && Number.isFinite(current) ? saved !== current : payload.serverUpdatedAt !== version;
}

function readXsrfToken() {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
}

export default function useDraftAutosave({
    key, data, extra = null, enabled = true, version = null, debounceMs = 800, server = true,
    serverDebounceMs = 2500, setData = null,
}) {
    const { props } = usePage();
    const userId = props?.auth?.user?.id ?? 'anon';
    const teamId = props?.currentTeam?.id ?? 'noteam';
    const { type, legacyType, mode, id: recordId } = key || {};
    const draftKey = type && mode ? draftStorageKey(userId, teamId, type, mode, recordId) : null;
    const serverEnabled = server && props?.questionnaireDraftsEnabled === true && teamId !== 'noteam';
    const [state, setState] = useState({});

    const scope = useMemo(() => {
        const legacyKey = legacyType && legacyType !== type
            ? draftStorageKey(userId, teamId, legacyType, mode, recordId)
            : null;
        const local = readStoredDraft(draftKey) || readStoredDraft(legacyKey);
        if (legacyKey && local && !readStoredDraft(draftKey)) {
            writeStoredDraft(draftKey, local);
            if (readStoredDraft(draftKey)) removeStoredDraft(legacyKey);
        }
        const working = draftKey ? readStoredDraft(workingDraftKey(draftKey)) : null;
        return {
            baseline: { fields: clean(data) || {}, extra: clean(extra) },
            pending: working || local,
            alternate: working && local && !equal(working.data, local.data) ? local : null,
            snapshot: null, captured: null, syncedData: null, step: null, revision: 0, id: null, ready: false, active: false,
            closing: false, inFlight: null, savedAt: null, waiting: false, serverError: false, localError: false, changed: false,
        };
        // Each user/team/form starts with its own baseline and in-flight work.
    }, [draftKey]);
    scope.values = { data, extra, enabled, version };

    const publish = () => {
        if (scope.active) setState({
            scope, pending: scope.pending, alternate: scope.alternate, savedAt: scope.savedAt,
            waiting: scope.waiting, serverError: scope.serverError, localError: scope.localError,
        });
    };

    const capture = () => {
        const current = scope.values;
        if (!current.enabled || scope.closing || (scope.captured?.data === current.data &&
            scope.captured?.extra === current.extra && scope.captured?.version === current.version)) return;

        scope.captured = current;
        scope.snapshot = payloadFor(current.data, scope.baseline, current.extra, current.version, scope.step);
    };

    const persist = () => {
        capture();
        if (!draftKey || scope.closing || !scope.snapshot) return;
        const failed = !writeStoredDraft(scope.pending ? workingDraftKey(draftKey) : draftKey, scope.snapshot);
        if (failed !== scope.localError) {
            scope.localError = failed;
            publish();
        }
    };

    const applyRemoteState = (response, conflict = false) => {
        scope.ready = true;
        const remote = response?.draft || response?.drafts?.[0];
        scope.revision = response?.revision ?? remote?.revision ?? 0;
        scope.id = remote?.id ?? null;
        scope.syncedData = remote ? clean(remote.data) : null;

        if (response?.discarded_at && draftKey) {
            discardStoredDraft(draftKey, response.discarded_at, response.revision);
            scope.pending = readStoredDraft(workingDraftKey(draftKey)) || readStoredDraft(draftKey);
            scope.alternate = null;
        }

        if (remote) {
            const saved = remotePayload(remote);
            const local = scope.snapshot || scope.pending;
            if (local && !equal(local.data, saved.data)) scope.alternate = local;
            scope.pending = saved;
        } else if (conflict && scope.snapshot && response?.discarded_at) {
            // A remote discard must be acknowledged before this tab can save again.
            scope.pending = scope.snapshot;
        }
        publish();
    };

    const saveServer = (keepalive = false) => {
        if (!draftKey || !serverEnabled || !scope.ready || scope.closing || scope.pending ||
            !scope.values.enabled || !scope.snapshot || scope.inFlight) return;

        const snapshot = scope.snapshot;
        if (equal(snapshot.data, scope.syncedData)) return;

        const body = {
            team_id: teamId, module: type, mode, questionnaire_id: mode === 'edit' ? recordId : 0,
            revision: scope.revision, data: snapshot.data, files_meta: snapshot.filesMeta,
            progress: snapshot.progress, step: snapshot.step, step_label: snapshot.step_label,
            client_updated_at: snapshot.savedAt, record_updated_at: snapshot.serverUpdatedAt,
        };
        const json = JSON.stringify(body);
        if (keepalive && new Blob([json]).size > KEEPALIVE_BYTES) return;

        scope.waiting = true;
        publish();
        scope.inFlight = (async () => {
            try {
                let response;
                if (keepalive) {
                    const token = readXsrfToken();
                    const result = await fetch(route('questionnaires.drafts.store'), {
                        method: 'POST', keepalive: true,
                        headers: {
                            'Content-Type': 'application/json', Accept: 'application/json',
                            'X-Requested-With': 'XMLHttpRequest',
                            ...(token ? { 'X-XSRF-TOKEN': token } : {}),
                        },
                        body: json,
                    });
                    response = await result.json();
                    if (!result.ok) throw { response: { status: result.status, data: response } };
                } else {
                    ({ data: response } = await window.axios.post(route('questionnaires.drafts.store'), body));
                }
                scope.id = response.draft.id;
                scope.syncedData = snapshot.data;
                scope.revision = response.draft.revision;
                scope.savedAt = response.draft.updated_at;
                scope.serverError = false;
                if (!scope.closing && scope.snapshot === snapshot) {
                    snapshot.revision = scope.revision;
                    persist();
                    scope.snapshot = null;
                }
            } catch (error) {
                if (!scope.closing && error.response?.status === 409 && 'revision' in (error.response.data || {})) {
                    applyRemoteState(error.response.data, true);
                } else if (!scope.closing) {
                    scope.serverError = true;
                }
            } finally {
                scope.inFlight = null;
                scope.waiting = false;
                publish();
                if (!scope.closing && scope.snapshot && scope.snapshot !== snapshot && !scope.serverError) saveServer();
            }
        })();
    };

    const handlers = useRef(null);
    handlers.current = { persist, saveServer, applyRemoteState };

    useEffect(() => {
        scope.active = true;
        publish();
        const onFocus = (event) => {
            const section = event.target?.closest?.('section[id], [data-draft-section]');
            if (!section) return;
            scope.step = {
                id: (section.id || section.getAttribute('data-draft-section'))?.slice(0, 120),
                label: (section.getAttribute('data-draft-label') ||
                    section.querySelector('h1, h2, h3, legend')?.textContent?.trim())?.slice(0, 180),
            };
        };
        const onPageHide = () => {
            handlers.current.persist();
            handlers.current.saveServer(true);
        };
        const onVisibility = () => {
            if (document.visibilityState === 'hidden') onPageHide();
        };
        document.addEventListener('focusin', onFocus);
        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('pagehide', onPageHide);
        return () => {
            scope.active = false;
            // The last rendered input can be newer than the debounce timer.
            persist();
            document.removeEventListener('focusin', onFocus);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('pagehide', onPageHide);
        };
    }, [scope]);

    useEffect(() => {
        if (!draftKey || !serverEnabled) return;
        let cancelled = false;
        const load = async () => {
            if (scope.closing || scope.inFlight) return;
            if (scope.ready) {
                handlers.current.saveServer();
                return;
            }
            try {
                const { data: result } = await window.axios.get(route('questionnaires.drafts.index'), {
                    params: { team_id: teamId, module: type, mode, questionnaire_id: recordId ?? 0, include_data: 1 },
                });
                if (!cancelled && !scope.closing) handlers.current.applyRemoteState(result);
                if (!cancelled && !scope.pending) handlers.current.saveServer();
            } catch {
                if (!cancelled && !scope.closing) {
                    scope.serverError = true;
                    publish();
                }
            }
        };
        load();
        window.addEventListener('online', load);
        return () => {
            cancelled = true;
            window.removeEventListener('online', load);
        };
    }, [scope, serverEnabled]);

    useEffect(() => {
        if (!draftKey || !enabled || scope.closing) return;
        capture();
        if (!scope.snapshot) {
            if (scope.changed && !scope.pending) finish(true);
            return;
        }
        scope.changed = true;
        if (scope.pending) publish();

        const localTimer = setTimeout(persist, debounceMs);
        const serverTimer = setTimeout(saveServer, serverDebounceMs);
        return () => {
            clearTimeout(localTimer);
            clearTimeout(serverTimer);
        };
    }, [scope, data, extra, enabled, version, debounceMs, serverDebounceMs, serverEnabled]);

    const restoreDraft = (useLocal = false) => {
        const chosen = useLocal ? scope.snapshot || scope.alternate : scope.pending;
        if (!chosen) return null;
        const restored = clean(chosen.data) || {};
        const copy = { ...chosen, data: restored, savedAt: new Date().toISOString() };
        scope.pending = null;
        scope.alternate = null;
        scope.step = { id: chosen.step, label: chosen.step_label };
        scope.snapshot = copy;
        writeStoredDraft(draftKey, copy);
        removeStoredDraft(workingDraftKey(draftKey));
        publish();
        if (chosen.step) requestAnimationFrame(() => document.getElementById(chosen.step)?.scrollIntoView());
        return restored;
    };

    const applyDraft = (useLocal = false) => {
        if (typeof setData !== 'function') return;
        const restored = restoreDraft(useLocal);
        if (!restored) return;
        setData((previous) => {
            const next = { ...previous };
            Object.entries(restored).forEach(([field, value]) => {
                if (Object.hasOwn(previous, field) && !(FILE_FIELDS.includes(field) && previous[field] instanceof Blob)) {
                    next[field] = value;
                }
            });
            return next;
        });
    };

    const finish = async (discard) => {
        if (scope.closing) return;
        const allowDelete = discard || !scope.pending;
        scope.closing = true;
        scope.changed = false;
        scope.snapshot = null;
        scope.baseline = { fields: clean(scope.values.data) || {}, extra: clean(scope.values.extra) };
        if (allowDelete) {
            scope.pending = null;
            scope.alternate = null;
            removeStoredDraft(draftKey);
            if (draftKey) removeStoredDraft(workingDraftKey(draftKey));
        }
        publish();

        try {
            await scope.inFlight;
            if (allowDelete && serverEnabled && scope.id) {
                const { data: result } = await window.axios.delete(route('questionnaires.drafts.destroy', scope.id), {
                    data: { team_id: teamId, revision: scope.revision },
                });
                scope.revision = result.revision;
                scope.id = null;
                scope.syncedData = null;
            }
        } catch (error) {
            if (error.response?.status === 409 && 'revision' in (error.response.data || {})) {
                applyRemoteState(error.response.data, true);
            } else {
                scope.serverError = true;
            }
        } finally {
            scope.closing = false;
            if (scope.active && scope.values.enabled) {
                scope.captured = null;
                persist();
                saveServer();
            }
            publish();
        }
    };

    const currentState = state.scope === scope ? state : {};
    const pendingDraft = scope.pending;
    const hadFiles = Object.values(pendingDraft?.filesMeta || {}).some(Boolean);

    return {
        pendingDraft, restoreDraft, applyDraft, discardDraft: () => finish(true), clear: () => finish(false),
        lastSavedAt: pendingDraft?.savedAt || currentState.savedAt || null, hadFiles,
        serverNewer: recordChanged(pendingDraft, version), draftKey,
        savingServer: !!currentState.waiting, lastServerSaveAt: currentState.savedAt || null,
        serverError: !!currentState.serverError, localError: !!currentState.localError,
        localAlternative: !!(scope.alternate || (pendingDraft && scope.snapshot)),
    };
}
