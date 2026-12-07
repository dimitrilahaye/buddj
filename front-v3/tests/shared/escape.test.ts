import { describe, expect, it } from 'vitest';
import { escapeAttr } from '../../src/shared/escape.js';

describe('esc-01 : échappement des valeurs d’attribut', () => {
  it('échappe aussi l’esperluette et l’apostrophe', () => {
    expect(escapeAttr(`Tom & Jerry's "show" <b>`)).toBe('Tom &amp; Jerry&#39;s &quot;show&quot; &lt;b&gt;');
  });

  it('ne peut pas sortir d’un attribut entre apostrophes', () => {
    const host = document.createElement('div');
    host.innerHTML = `<span title='${escapeAttr("x' onmouseover='alert(1)")}'></span>`;

    const span = host.querySelector('span')!;
    expect(span.getAttribute('onmouseover')).toBeNull();
    expect(span.getAttribute('title')).toBe("x' onmouseover='alert(1)");
  });
});
