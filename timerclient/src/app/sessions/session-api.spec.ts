import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { IntervalSession, IntervalSessionRequest, SessionApi } from './session-api';

describe('SessionApi', () => {
  let api: SessionApi;
  let http: HttpTestingController;

  const request: IntervalSessionRequest = {
    startedAt: '2026-11-19T17:32:05Z',
    totalMs: 1245000,
    rounds: 5,
    workMs: 180000,
    restMs: 60000,
  };
  const saved: IntervalSession = { id: 'abc-123', ...request };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(SessionApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists sessions with GET /api/sessions', () => {
    let result: IntervalSession[] | undefined;
    api.list().subscribe((sessions) => (result = sessions));

    const req = http.expectOne('/api/sessions');
    expect(req.request.method).toBe('GET');
    req.flush([saved]);

    expect(result).toEqual([saved]);
  });

  it('creates a session with POST /api/sessions', () => {
    let result: IntervalSession | undefined;
    api.create(request).subscribe((session) => (result = session));

    const req = http.expectOne('/api/sessions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(saved, { status: 201, statusText: 'Created' });

    expect(result).toEqual(saved);
  });

  it('updates a session with PUT /api/sessions/{id}', () => {
    let result: IntervalSession | undefined;
    api.update('abc-123', request).subscribe((session) => (result = session));

    const req = http.expectOne('/api/sessions/abc-123');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(saved);

    expect(result).toEqual(saved);
  });

  it('removes a session with DELETE /api/sessions/{id}', () => {
    let done = false;
    api.remove('abc-123').subscribe(() => (done = true));

    const req = http.expectOne('/api/sessions/abc-123');
    expect(req.request.method).toBe('DELETE');
    req.flush(null, { status: 204, statusText: 'No Content' });

    expect(done).toBe(true);
  });

  it('passes errors on to the caller', () => {
    let status: number | undefined;
    api.list().subscribe({ error: (err) => (status = err.status) });

    http.expectOne('/api/sessions').flush(null, { status: 500, statusText: 'Server Error' });

    expect(status).toBe(500);
  });
});
