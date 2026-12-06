/**
 * Garde de sortie du routeur : retient navigations, remplacements et retours arrière jusqu’à confirmation.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createRouter, type LeaveGuard } from '../../src/router.js';

function setup() {
  const outlet = document.createElement('main');
  const mount = (name: string) => () => {
    const el = document.createElement('section');
    el.dataset.screen = name;
    return el;
  };
  const router = createRouter({
    outlet,
    routes: [
      { name: 'editor', pattern: '/editor', handle: mount('editor') },
      { name: 'list', pattern: '/list', handle: mount('list') },
    ],
    defaultRoute: { name: 'list', path: '/list' },
  });
  const shown = () => (outlet.firstElementChild as HTMLElement | null)?.dataset.screen;
  return { router, shown };
}

function holdingGuard(): { guard: LeaveGuard; proceed: () => void; calls: () => number } {
  let pending: (() => void) | null = null;
  let count = 0;
  return {
    guard: (proceed) => {
      count += 1;
      pending = proceed;
    },
    proceed: () => pending?.(),
    calls: () => count,
  };
}

async function settle(): Promise<void> {
  await new Promise((r) => setTimeout(r, 0));
}

describe('garde de sortie du routeur', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/editor');
  });

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('laisse passer la navigation sans garde', async () => {
    const { router, shown } = setup();
    router.init();
    router.navigate('/list');
    await settle();
    expect(window.location.pathname).toBe('/list');
    expect(shown()).toBe('list');
  });

  it('retient la navigation jusqu’à confirmation, puis lève la garde', async () => {
    const { router, shown } = setup();
    router.init();
    await settle();
    const hold = holdingGuard();
    router.setLeaveGuard(hold.guard);

    router.navigate('/list');
    await settle();
    expect(window.location.pathname).toBe('/editor');
    expect(shown()).toBe('editor');

    hold.proceed();
    await settle();
    expect(window.location.pathname).toBe('/list');
    expect(shown()).toBe('list');

    router.navigate('/editor');
    await settle();
    expect(hold.calls()).toBe(1);
    expect(shown()).toBe('editor');
  });

  it('retient aussi un remplacement d’adresse', async () => {
    const { router } = setup();
    router.init();
    await settle();
    const hold = holdingGuard();
    router.setLeaveGuard(hold.guard);
    router.replace('/list');
    expect(window.location.pathname).toBe('/editor');
    hold.proceed();
    expect(window.location.pathname).toBe('/list');
  });

  it('remet l’adresse en place sur un retour arrière retenu', async () => {
    const { router, shown } = setup();
    router.init();
    await settle();
    const hold = holdingGuard();
    router.setLeaveGuard(hold.guard);

    window.history.pushState(null, '', '/list');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await settle();
    expect(window.location.pathname).toBe('/editor');
    expect(shown()).toBe('editor');

    hold.proceed();
    await settle();
    expect(window.location.pathname).toBe('/list');
    expect(shown()).toBe('list');
  });

  it('ne retient plus rien une fois la garde retirée', async () => {
    const { router, shown } = setup();
    router.init();
    await settle();
    const hold = holdingGuard();
    router.setLeaveGuard(hold.guard);
    router.setLeaveGuard(null);
    router.navigate('/list');
    await settle();
    expect(hold.calls()).toBe(0);
    expect(shown()).toBe('list');
  });
});
