import { describe, it, expect } from 'vitest';
import { POST } from './route';

describe('POST /api/analytics/web-vitals', () => {
  it('returns a 2xx response for a valid payload', async () => {
    const body = {
      name: 'LCP',
      value: 1234.5,
      rating: 'good',
      id: 'v1-1234567890',
      navigationType: 'navigate',
    };

    const request = new Request('http://localhost/api/analytics/web-vitals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    const response = await POST(request);

    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);
  });

  it('returns a 400 response for a malformed JSON body', async () => {
    const request = new Request('http://localhost/api/analytics/web-vitals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{ not valid json',
    });

    const response = await POST(request);

    expect(response.status).toBe(400);
  });

  it('accepts the payload the web-vitals reporter sends and does not echo it back', async () => {
    const request = new Request('http://localhost/api/analytics/web-vitals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'CLS', value: 0.02, rating: 'good', path: '/courses', timestamp: 1 }),
    });

    const response = await POST(request);

    expect(response.status).toBe(202);
    expect(await response.json()).toEqual({ ok: true });
  });

  it.each([
    ['an unknown metric name', { name: 'TTFB', value: 10, rating: 'good' }],
    ['a non-numeric value', { name: 'LCP', value: 'fast', rating: 'good' }],
    ['an unknown rating', { name: 'LCP', value: 10, rating: 'excellent' }],
    ['missing fields', { name: 'LCP' }],
    ['a non-object body', ['LCP', 10]],
  ])('returns 400 with the validation issues for %s', async (_label, body) => {
    const request = new Request('http://localhost/api/analytics/web-vitals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toBe('Invalid web-vitals payload');
    expect(json.issues.length).toBeGreaterThan(0);
  });
});
