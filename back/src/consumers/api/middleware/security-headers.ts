import { NextFunction, Request, Response } from "express";

/**
 * En-têtes de sécurité d'une API JSON, l'équivalent utile de helmet
 * (dont le module ESM ne se charge pas sous le loader ts-node/esm des tests).
 */
const HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
};

export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  res.set(HEADERS);
  next();
};
