import type { Plugin } from 'vite';

export function contentSecurityPolicy({ apiUrl }: { apiUrl: string }): string {
  void apiUrl;
  return '';
}

export function contentSecurityPolicyPlugin({ apiUrl }: { apiUrl: string }): Plugin {
  void apiUrl;
  return {
    name: 'buddj-content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [],
  };
}
