import type {IntervalSession} from "./session";
import {formatStart, formatDuration, formatSetting} from "./format";
import styles from "./SessionTable.module.css"

interface SessionRowProps {
    session: IntervalSession;
    onDelete: (id: string) => void;
}

export function SessionRow({session, onDelete}: SessionRowProps) {

    return (
        <tr>
            <td>{formatStart(session.startedAt)}</td>
            <td>{formatDuration(session.totalMs)}</td>
            <td>{session.rounds}</td>
            <td>{formatSetting(session.workMs)} / {formatSetting(session.restMs)}</td>
            <td>
                <button title="Remove" onClick={() => onDelete(session.id)}
                        aria-label={`Delete session from ${formatStart(session.startedAt)}`}
                        className={styles.remove}>
                    <svg width="17" height="17" viewBox="0 0 24 24"
                         fill="none"
                         stroke="currentColor"
                         strokeWidth="2"
                         strokeLinecap="round"
                         strokeLinejoin="round"
                        aria-hidden="true">
                        <path d="M10 11v6"/>
                        <path d="M14 11v6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
                        <path d="M3 6h18"/>
                        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                </button>
            </td>
        </tr>
    )
}
