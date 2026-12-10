import type {IntervalSession} from "./session";
import {SessionRow} from "./SessionRow"
import styles from "./SessionTable.module.css"

interface SessionTableProps {
    sessions: IntervalSession[];
    onDelete: (id: string) => void;
}

export function SessionTable({sessions, onDelete}: SessionTableProps) {

    return (
        <table className={styles.table}>
            <thead>
            <tr>
                <th>Started</th>
                <th>Total</th>
                <th>Rounds</th>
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
