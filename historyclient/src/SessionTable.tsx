import type {IntervalSession} from "./session";
import {SessionRow} from "./SessionRow"

interface SessionTableProps {
    sessions: IntervalSession[];
    onDelete: (id: string) => void;
}

export function SessionTable({sessions, onDelete}: SessionTableProps) {

    return (
        <table>
            <thead>
            <tr>
                <th>Started</th>
                <th>Total time</th>
                <th>Full Rounds</th>
                <th>Work / Rest</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            {sessions.map((session) =>
                (<SessionRow key={session.id} session={session} onDelete={onDelete}/>
                ))}

            </tbody>
        </table>
    )
}
