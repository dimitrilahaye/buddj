import { describe, expect, it } from 'vitest';
import type { HtmlTagDescriptor } from 'vite';
import {
  contentSecurityPolicy,
  contentSecurityPolicyPlugin,
} from '../../src/build/content-security-policy.js';

const API_URL = 'https://api.buddj.example/v1/';

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...values]) => [name!, values])
  );
}

describe('CSP du front', () => {
  const policy = directives(contentSecurityPolicy({ apiUrl: API_URL }));

  it('csp-01 : seuls les scripts du site s’exécutent', () => {
    expect(policy.get('script-src')).toEqual(["'self'"]);
    expect(policy.get('default-src')).toEqual(["'self'"]);
  });

  it('csp-02 : les requêtes ne partent que vers le site et l’origine de l’API', () => {
    expect(policy.get('connect-src')).toEqual(["'self'", 'https://api.buddj.example']);
  });

  it('csp-03 : Google Fonts autorisé, pas d’objets, base et formulaires limités au site', () => {
    expect(policy.get('style-src')).toEqual(["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com']);
    expect(policy.get('font-src')).toEqual(["'self'", 'https://fonts.gstatic.com']);
    expect(policy.get('img-src')).toEqual(["'self'", 'data:']);
    expect(policy.get('object-src')).toEqual(["'none'"]);
    expect(policy.get('base-uri')).toEqual(["'self'"]);
    expect(policy.get('form-action')).toEqual(["'self'"]);
  });

  it('csp-04 : la politique est injectée en tête du HTML, au build seulement', () => {
    const plugin = contentSecurityPolicyPlugin({ apiUrl: API_URL });
    const transform = plugin.transformIndexHtml as (html: string) => HtmlTagDescriptor[];

    const [tag] = transform('<html><head></head><body></body></html>');

    expect(plugin.apply).toBe('build');
    expect(tag).toEqual({
      tag: 'meta',
      attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy({ apiUrl: API_URL }) },
      injectTo: 'head-prepend',
    });
  });
});
