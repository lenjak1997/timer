import type {IntervalSession} from "./session";
import {formatStart, formatDuration, formatSetting} from "./format";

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
            <td><button onClick={() => onDelete(session.id)}
                        aria-label={`Delete session from ${formatStart(session.startedAt)}`}>Remove</button></td>
        </tr>
    )
}
