import type { Plugin } from 'vite';

/**
 * CSP du front, posée par une balise <meta> au build.
 * - Scripts : uniquement ceux du site (pas d'inline, pas d'eval).
 * - Styles inline tolérés : des composants posent des attributs style="".
 * - Requêtes : le site et l'API seulement.
 * Une <meta> ignore frame-ancestors : l'anti-iframe passe par un en-tête sur l'hébergeur.
 */
export function contentSecurityPolicy({ apiUrl }: { apiUrl: string }): string {
  const apiOrigin = new URL(apiUrl).origin;
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    `connect-src 'self' ${apiOrigin}`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

/** Injecte la CSP en tête du HTML de build ; le serveur de dev (HMR inline) n'est pas concerné. */
export function contentSecurityPolicyPlugin({ apiUrl }: { apiUrl: string }): Plugin {
  return {
    name: 'buddj-content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: contentSecurityPolicy({ apiUrl }) },
        injectTo: 'head-prepend',
      },
    ],
  };
}
