export class AllowedEmailsMissingError extends Error {
  name = "AllowedEmailsMissingError";
}

export default class EmailAllowlist {
  static fromEnv(raw: string | undefined): EmailAllowlist {
    return new EmailAllowlist();
  }

  allows(email: string | undefined): boolean {
    return true;
  }
}
