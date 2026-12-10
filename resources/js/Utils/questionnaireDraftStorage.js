const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const draftStorageKey = (userId, teamId, type, mode, id) =>
    `draft:${userId}:${teamId}:${type}:${mode}:${id ?? 'new'}`;

export const workingDraftKey = (key) => `${key}:working`;

export function removeStoredDraft(key) {
    if (!key) return;
    try {
        window.localStorage.removeItem(key);
    } catch {}
}

export function readStoredDraft(key) {
    if (!key) return null;
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;
        const payload = JSON.parse(raw);
        const age = Date.now() - Date.parse(payload?.savedAt);
        if (payload?.v === 1 && payload.data && Number.isFinite(age) && age <= TTL_MS) {
            return payload;
        }
    } catch {}
    removeStoredDraft(key);
    return null;
}

export function writeStoredDraft(key, payload) {
    if (!key) return false;
    try {
        window.localStorage.setItem(key, JSON.stringify(payload));
        return true;
    } catch {
        return false;
    }
}

export function discardStoredDraft(key, discardedAt, revision) {
    for (const candidate of [key, workingDraftKey(key)]) {
        const stored = readStoredDraft(candidate);
        if (stored && ((stored.revision && stored.revision < revision) || Date.parse(stored.savedAt) <= Date.parse(discardedAt))) {
            removeStoredDraft(candidate);
        }
    }
}

export function listStoredDrafts(userId, teamId) {
    if (!userId || !teamId) return [];
    const prefix = `draft:${userId}:${teamId}:`;
    try {
        return Object.keys(window.localStorage).flatMap((key) => {
            if (!key.startsWith(prefix)) return [];
            const match = key.slice(prefix.length).match(/^([a-z0-9_-]+):(create|edit):(new|\d+)(?::working)?$/);
            if (!match) return [];
            const payload = readStoredDraft(key);
            if (!payload) return [];
            const [, type, mode, id] = match;
            return [{ userId, teamId, type, mode, recordId: id === 'new' ? 0 : Number(id), payload }];
        });
    } catch {
        return [];
    }
}
