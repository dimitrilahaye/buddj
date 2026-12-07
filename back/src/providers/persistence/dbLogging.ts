import { LoggerOptions } from "typeorm";

export class DbLoggingLevelError extends Error {
  name = "DbLoggingLevelError";
}

export function parseDbLogging(raw: string | undefined): LoggerOptions {
  return true;
}
