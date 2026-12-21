import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getCategoriesForSitemap,
  getCertificateVerification,
  getCourseForMetadata,
} from './server';

const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;

describe('server API helpers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalApiUrl === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
    }
    vi.resetModules();
  });

  it('returns the verification payload and never caches the request', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { valid: true, certificate: { id: 'c1' } } }), {
        status: 200,
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCertificateVerification('c1')).resolves.toEqual({
      valid: true,
      certificate: { id: 'c1' },
    });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/certificates\/verify\/c1$/);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-store' });
  });

  it('resolves to null for a non-OK response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 404 })));
    await expect(getCertificateVerification('missing')).resolves.toBeNull();
  });

  it('resolves to null instead of hanging or throwing when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
    await expect(getCertificateVerification('c1')).resolves.toBeNull();
  });

  it('normalizes a trailing slash in NEXT_PUBLIC_API_URL for metadata reads', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.com/v1/';
    vi.resetModules();
    const { getCourseForMetadata: getCourse } = await import('./server');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { id: 'course-1' } }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCourse('course-1')).resolves.toEqual({ id: 'course-1' });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.example.com/v1/courses/course-1',
    );
  });

  it('returns [] when categories payload is not an array', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { bad: true } }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(getCategoriesForSitemap()).resolves.toEqual([]);
  });
});
