import type {IntervalSession} from "./session";

export async function listSessions(): Promise<IntervalSession[]> {
    const response = await fetch('/api/sessions')
    if (!response.ok) {
        throw new Error(`Couldn't load sessions: ${response.status}`)
    }
    return response.json()
}

export async function removeSession(id: string): Promise<void> {
    const response = await fetch(`/api/sessions/${encodeURIComponent(id)}`, {method: "DELETE"})
    if (!response.ok) {
        throw new Error(`Couldn't remove session: ${response.status}`)
    }
}
