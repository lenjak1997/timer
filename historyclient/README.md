# History

A small React app that lists saved interval sessions and lets you delete them. It's step 4 of [the interval session spec](../docs/interval-sessions-spec.md), built with Vite, React and TypeScript.

## Running it

The app needs the Spring Boot backend for its data. From the repo root:

```sh
./mvnw spring-boot:run
```

Then, in this folder:

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. The dev server forwards `/api` to the backend on `localhost:8080` (see `server.proxy` in `vite.config.ts`).

To try deleting without touching your real sessions, start the backend on a copy of the data file:

```sh
cp data/interval-sessions.json /tmp/test-sessions.json
./mvnw spring-boot:run -Dspring-boot.run.arguments=--timer.sessions-file=/tmp/test-sessions.json
```

## Tests

```sh
npm test            # watches and reruns on save
npm test -- --run   # runs once
```

`./mvnw verify` in the repo root also runs these tests, together with the backend and Angular tests.

## Files

| File | What it does |
| --- | --- |
| `src/App.tsx` | Loads the sessions and shows the loading, empty and error states |
| `src/SessionTable.tsx`, `src/SessionRow.tsx` | The table and one row, with the Remove button |
| `src/sessionApi.ts` | `fetch` calls to `/api/sessions` |
| `src/format.ts` | Formats dates, total times and work/rest settings |
| `src/session.ts` | The `IntervalSession` type |
