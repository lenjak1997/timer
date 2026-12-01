const pad = (n: number) => n.toString().padStart(2, '0');

export function formatStart(iso: string): string {
    const date = new Date(iso);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000)
    const hour = Math.floor(totalSeconds / 3600)
    const min = Math.floor((totalSeconds % 3600) / 60)
    const sec = totalSeconds % 60
    return hour > 0 ? `${hour}:${pad(min)}:${pad(sec)}` : `${pad(min)}:${pad(sec)}`
}

export function formatSetting(ms: number): string {
    const totalSeconds = Math.round(ms / 1000)
    return `${Math.floor(totalSeconds / 60)}:${pad(totalSeconds % 60)}`
}
