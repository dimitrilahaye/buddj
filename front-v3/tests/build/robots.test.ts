import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8');

describe('Invisibilité aux robots', () => {
  it('rob-01 : robots.txt interdit tout le site à tous les robots, IA comprises', () => {
    const robots = read('../../public/robots.txt');

    expect(robots).toMatch(/User-agent: \*\nDisallow: \/\n/);
    expect(robots).toContain('User-agent: GPTBot');
    expect(robots).toContain('User-agent: ClaudeBot');
    expect(robots).toContain('User-agent: Google-Extended');
  });

  it('rob-02 : la page demande à ne pas être indexée ni reprise', () => {
    const html = read('../../index.html');

    expect(html).toContain(
      '<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai">'
    );
  });
});
