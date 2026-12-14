# Interval session history: specification

2026-11-19 · Lena Jakobsson

## Overview

A finished interval session can be saved to the Spring Boot backend with a Save button, and saved sessions are listed in History, a separate small React app. Each saved session records when it started, its total active time, how many rounds were completed, and its work/rest settings.

**In scope**

- A JSON file store and REST API on the backend (`/api/sessions`).
- A Save button in the Interval tab.
- A History app in React (`historyclient/`) that lists and deletes sessions.

**Out of scope**

- Hosting the backend publicly, login, and multiple users. The app runs on one local machine.
- Saving stopwatch-only sessions.
- Editing a saved session from History.

## Data model

A session is one record, `IntervalSession`. The client sends every field except `id`, which the server sets.

| Field | JSON type | Java type | Rule | Meaning |
| --- | --- | --- | --- | --- |
| `id` | string | `String` | Set by server (UUID) | Identifies the session |
| `startedAt` | string (ISO-8601, UTC) | `Instant` | Required | When Start was first pressed |
| `totalMs` | number | `long` | ≥ 0 | Active interval time in ms, pauses not counted |
| `rounds` | number | `int` | ≥ 0 | Rounds whose work phase was finished |
| `workMs` | number | `long` | > 0 | Work setting in ms |
| `restMs` | number | `long` | > 0 | Rest setting in ms |

Example:

```json
{
  "id": "3f2c6a1e-8b4d-4c2f-9e7a-1d5b6c7e8f90",
  "startedAt": "2026-11-19T17:32:05Z",
  "totalMs": 1245000,
  "rounds": 5,
  "workMs": 180000,
  "restMs": 60000
}
```

**Rounds rule:** a round counts once its work phase is finished. With cycle = work + rest, rounds = floor(totalMs / cycle), plus 1 if the rest of the time (totalMs mod cycle) is at least work. For example, stopping halfway through round 3's work phase gives 2.

## Backend API

The API is a JSON REST resource at `/api/sessions`, implemented by `IntervalSessionController` in package `com.jakobsson.timer.session`.

| Method | Path | Request body | Success | Errors |
| --- | --- | --- | --- | --- |
| `GET` | `/api/sessions` | none | `200` with every session, newest `startedAt` first | none |
| `POST` | `/api/sessions` | session without `id` | `201` with the saved session, `Location: /api/sessions/{id}` | `400` invalid body |
| `PUT` | `/api/sessions/{id}` | session without `id` | `200` with the updated session | `400` invalid body, `404` unknown id |
| `DELETE` | `/api/sessions/{id}` | none | `204` | `404` unknown id |

- The request body is `IntervalSessionRequest`, validated with Jakarta Bean Validation (`spring-boot-starter-validation`, `@Valid`).
- Errors use Spring's problem response (`application/problem+json`), turned on with `spring.mvc.problemdetails.enabled=true`.
- The existing `GET /timer` endpoint is not changed.

## File storage

All sessions live in one JSON file, which `IntervalSessionRepository` reads at startup and rewrites on every change.

- **Location:** property `timer.sessions-file`, default `./data/interval-sessions.json` (relative to where the app is started). The folder is created if missing.
- **Format:** a JSON array of `IntervalSession` objects, pretty-printed so it is easy to read.
- **Missing file:** treated as an empty list. An unreadable or invalid file stops startup with a clear error, so data is never silently overwritten.
- **Atomic writes:** each write goes to a temp file in the same folder, then `Files.move(..., ATOMIC_MOVE, REPLACE_EXISTING)` puts it in place. A crash cannot leave a half-written file.
- **Concurrency:** the list is kept in memory, and every read and write method is `synchronized`. One user on one machine needs nothing more.
- **Git:** `data/` is added to `.gitignore`.

## Frontend: Save button

A Save button in the Interval tab sends the current session to the backend. It is enabled only when the timer is stopped and has unsaved time.

- **Session start:** the first `start()` with `elapsedMs() === 0` records `startedAt = new Date()`. Start after Stop resumes the same session.
- **Placement:** after Reset in the button row. It is always shown, only disabled, so the layout does not jump.
- **Enabled when:** not running, `elapsedMs() > 0`, there is time not yet saved, and no save is in progress.
- **Payload:** `startedAt`, `totalMs = elapsedMs()`, `rounds = completedRounds(...)`, `workMs`, `restMs`.
- **Create vs update:** the first save `POST`s and keeps the returned `id`. If you resume and save again, it `PUT`s to that `id`, so there is never a duplicate. Reset clears `startedAt` and the `id`.
- **Status line** under the buttons, always rendered and hidden when empty: "Saving…", "Saved", or "Couldn't save. Is the server running?".
- **Code:** a `SessionApi` service (`HttpClient`) with `list()`, `create()`, `update()` and `remove()`. `provideHttpClient(withFetch())` is added in `app.config.ts`.

## Frontend: History app (React)

History is a separate Vite + React + TypeScript app in `historyclient/`, not a third tab in the Angular app. It was built this way to learn React with no Angular glue in the way. It lists saved sessions newest first, and each one can be deleted.

- **Where it lives:** the app is built with Vite's `base: '/history/'` and served at `/history/`. Maven copies its build into the jar under `static/history`, and `HistoryPageConfig` makes Spring Boot serve `/history/index.html` for `/history/` (and redirects `/history` there). The Angular service worker's `navigationUrls` exclude `/history`, so it doesn't answer those pages with the timer's `index.html`.
- **History tab in the timer:** a third item in the Stopwatch/Interval pill, styled like a tab but a plain link (`<a href="history/">`), since it opens another page. While the stopwatch or interval timer runs, it has no `href` and `aria-disabled="true"`, because leaving the page would stop the timer.
- **Loading:** the list loads from `GET /api/sessions` once, when the page opens (`useEffect`). The calls live in `src/sessionApi.ts` (`listSessions()`, `removeSession()`), which uses `fetch` with the same relative path as the Angular app.
- **Each row** (`SessionRow`, in a `SessionTable`): start date and time in local time (`yyyy-MM-dd HH:mm`), total time (`mm:ss`, or `h:mm:ss` from 1 hour), full rounds, and work/rest (`3:00 / 1:00`). The formatting is in `src/format.ts`.
- **Delete:** a round red bin-icon button per row (inline SVG, tooltip "Remove", labelled "Delete session from …" for screen readers) calls `DELETE /api/sessions/{id}` and removes the row when it succeeds. If it fails, the row stays and an alert says "Couldn't delete session. Is the server running?".
- **States:** "Loading…", "No saved sessions yet.", and "Couldn't load history sessions. Is the server running?".
- **Styling:** matches the Angular timer (same font, colours, centred column and pill shapes). Global rules are in `src/index.css`; each component has a CSS Module (`App.module.css`; `SessionTable.module.css`, shared with `SessionRow`). A "← Timer" pill link (`href="../"`) leads back to the timer. The table has thin row lines and `tabular-nums`, and below 30rem a media query shrinks the font and padding and lets the start date wrap, so it fits a phone (checked at 393px). The page column uses `align-items: safe center` so a too-wide table never gets cut off on the left.

## Running locally

The frontend always calls the relative path `/api/sessions`, so it works wherever the backend serves or proxies the app.

| How you run it | URL | What makes `/api` work |
| --- | --- | --- |
| `./mvnw spring-boot:run` | `http://localhost:8080` | Same server, nothing extra |
| `ng serve` + backend running | `http://localhost:4200` | New `timerclient/proxy.conf.json` forwards `/api` to `localhost:8080`, set as `proxyConfig` in `angular.json`. It also forwards `/history` to the History dev server, when that runs |
| `npm run dev` in `historyclient` + backend running | `http://localhost:5173/history/` | The History app on its own. Vite's `server.proxy` in `vite.config.ts` forwards `/api` to `localhost:8080` |
| OpenShift Local, deployed by Argo CD | `https://timer-timer.apps-crc.testing` | The same jar as `spring-boot:run`, in a container. See [How deployment works](../README.md#how-deployment-works) |

## Testing

Every step ships with tests, and `./mvnw verify` runs the backend, Angular and React tests together. It also type-checks and builds the History app, which is not put in the jar.

**Backend (JUnit, MockMvc)**

- Repository, with `@TempDir`: a missing file gives an empty list; create, update and delete survive a restart (a new repository on the same file); the file is valid JSON after each write; an invalid file throws at startup.
- Controller: status codes and `Location` header from the API table; `400` for a missing `startedAt`, negative `totalMs` or zero `workMs`; `GET` returns newest first.
- `HistoryPageConfig`: `/history/` forwards to the History app's `index.html`, and `/history` redirects to `/history/`.

**Angular frontend (Vitest)**

- `completedRounds()`: mid-work, exactly at the end of work, mid-rest, several cycles.
- App: the History tab links to `history/`, and has no link while the stopwatch or the interval timer runs.
- Interval, with fake timers, `vi.setSystemTime` and `HttpTestingController`: Save is disabled before start and while running; Save sends the right body; a second Save after resuming sends `PUT`; Reset clears the saved id; the status line shows the error on a failed request.

**History app (Vitest, React Testing Library)**

- `format.ts`: start time in local time, total time under and from 1 hour (including exactly 1 hour), and work/rest settings.
- `App`, with `sessionApi` replaced by `vi.mock`: shows rows; the empty state; the error state; delete calls `removeSession` and removes the row; a failed delete shows the alert and keeps the row.
- Run on their own with `npm test` in `historyclient`.

## Implementation steps

The work is done in four steps, with a pause for review after each one.

| # | Step | Main files | Status |
| --- | --- | --- | --- |
| 1 | Backend: model, file repository, controller, tests | `session/*.java`, `application.properties`, `pom.xml`, `.gitignore` | Done |
| 2 | Frontend plumbing: `SessionApi`, HTTP setup, dev proxy | `sessions/session-api.ts`, `app.config.ts`, `proxy.conf.json`, `angular.json` | Done |
| 3 | Save button in Interval, `completedRounds()`, tests | `interval/interval.ts`, `interval.html`, `interval.spec.ts` | Done |
| 4 | History app in React, tests | `historyclient/`, `pom.xml` | Done |
