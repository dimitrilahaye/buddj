import { LoggerOptions } from "typeorm";

export class DbLoggingLevelError extends Error {
  name = "DbLoggingLevelError";
}

type LogLevel = Exclude<LoggerOptions, boolean | "all">[number];

const LEVELS: readonly LogLevel[] = ["query", "schema", "error", "warn", "info", "log", "migration"];

/** Sans réglage : pas de requêtes SQL (ni leurs paramètres) dans les logs, mais la progression des migrations. */
const DEFAULT_LEVELS: LogLevel[] = ["error", "warn", "migration"];

const isLevel = (level: string): level is LogLevel => (LEVELS as readonly string[]).includes(level);

/** Lit DB_LOGGING : vide = niveaux par défaut, « all » = tout, sinon niveaux séparés par des virgules. */
export function parseDbLogging(raw: string | undefined): LoggerOptions {
  const value = raw?.trim() ?? "";
  if (value === "") {
    return DEFAULT_LEVELS;
  }
  if (value === "all") {
    return "all";
  }
  const levels = value.split(",").map((level) => level.trim());
  const unknown = levels.filter((level) => !isLevel(level));
  if (unknown.length > 0) {
    throw new DbLoggingLevelError(
      `DB_LOGGING : niveau inconnu « ${unknown.join(", ")} » (attendus : all, ${LEVELS.join(", ")})`
    );
  }
  return levels as LogLevel[];
}
