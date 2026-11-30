import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

/** A saved interval session, as the backend returns it. */
export interface IntervalSession {
  /** Set by the server. */
  id: string;
  /** When Start was first pressed, ISO-8601 in UTC. */
  startedAt: string;
  /** Active interval time in ms, pauses not counted. */
  totalMs: number;
  /** Rounds whose work phase was finished. */
  rounds: number;
  workMs: number;
  restMs: number;
}

/** What the client sends to save a session: everything except the id. */
export type IntervalSessionRequest = Omit<IntervalSession, 'id'>;

/**
 * Talks to the backend's /api/sessions resource. The path is relative, so it
 * works wherever the backend serves the app or the dev server proxies /api.
 */
@Injectable({ providedIn: 'root' })
export class SessionApi {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/sessions';

  /** Every saved session, newest first. */
  list(): Observable<IntervalSession[]> {
    return this.http.get<IntervalSession[]>(this.url);
  }

  create(session: IntervalSessionRequest): Observable<IntervalSession> {
    return this.http.post<IntervalSession>(this.url, session);
  }

  update(id: string, session: IntervalSessionRequest): Observable<IntervalSession> {
    return this.http.put<IntervalSession>(`${this.url}/${encodeURIComponent(id)}`, session);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.url}/${encodeURIComponent(id)}`);
  }
}
