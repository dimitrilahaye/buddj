import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAuthServiceFromApi } from '../../src/adapters/auth-service-from-api.js';

describe('déconnexion côté API', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('out-02 : appelle POST /auth/logout avec le cookie de session', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const authService = createAuthServiceFromApi({ apiUrl: 'https://api.example/' });

    await authService.logout();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example/auth/logout',
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
  });
});
