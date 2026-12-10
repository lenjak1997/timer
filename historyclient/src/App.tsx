import type {IntervalSession} from "./session";
import {SessionTable} from "./SessionTable"
import {listSessions, removeSession} from "./sessionApi"
import {useState, useEffect} from "react";
import styles from "./App.module.css";

type Status = "loading" | "loaded" | "error"

function App() {

    const [sessions, setSessions]   = useState<IntervalSession[]>([])
    const [status, setStatus] = useState<Status>("loading")
    const [deleteFailed, setDeleteFailed] = useState<boolean>(false)

    useEffect(() => {
        let ignore = false
        listSessions()
            .then((result) => {
                if (!ignore) {
                    setSessions(result)
                    setStatus("loaded")
                }
            })
            .catch(() => {
                if (!ignore) {
                    setStatus("error")
                }
            })
        return () => {
            ignore = true
        }
    }, [])

    function handleDelete(id: string) {
        removeSession(id)
            .then(() => {
                setDeleteFailed(false)
                setSessions((current) => current.filter((session) => session.id !== id))
            })
            .catch(() => {
                setDeleteFailed(true)
            })
    }

    return (

        <main className={styles.page}>
            <a href="../" className={styles.backlink}>← Timer</a>
            <h1 className={styles.title}>History</h1>
            {deleteFailed &&
                <p role="alert" className={styles.error}>Couldn't delete session. Is the server running?</p>}
            {status === "loading" && <p>Loading…</p>}
            {status === "error" &&
                <p className={styles.error}>Couldn't load history sessions. Is the server running?</p>}
            {status === "loaded" && sessions.length === 0 && <p>No saved sessions yet.</p>}
            {status === "loaded" && sessions.length > 0 &&
                <SessionTable sessions={sessions} onDelete={handleDelete}/>}
        </main>
    );

}

export default App
