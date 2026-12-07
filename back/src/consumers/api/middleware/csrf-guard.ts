import { NextFunction, Request, Response } from "express";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const hasBody = (req: Request) =>
  req.headers["transfer-encoding"] !== undefined ||
  Number(req.headers["content-length"] ?? 0) > 0;

/**
 * Protection CSRF des écritures, nécessaire parce que le cookie de session est en SameSite=None.
 * - Un navigateur envoie toujours Origin sur une écriture cross-site : une origine hors FRONT_URL
 *   (ou opaque, « null ») est refusée. Sans Origin, c'est un client hors navigateur.
 * - Un corps doit être du JSON : un formulaire ou du texte brut, envoyables sans preflight CORS, sont refusés.
 */
export const csrfGuard = (trustedOrigins: string[]) => {
  const trusted = new Set(trustedOrigins.map((origin) => origin.replace(/\/$/, "")));

  return (req: Request, res: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }
    const origin = req.headers.origin;
    if (origin !== undefined && !trusted.has(origin)) {
      res.status(403).json({ success: false, message: "Origine non autorisée" });
      return;
    }
    if (hasBody(req) && !req.is("application/json")) {
      res.status(415).json({ success: false, message: "Le corps doit être du JSON" });
      return;
    }
    next();
  };
};
