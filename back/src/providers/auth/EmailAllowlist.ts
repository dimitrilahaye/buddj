export class AllowedEmailsMissingError extends Error {
  name = "AllowedEmailsMissingError";

  constructor() {
    super("ALLOWED_EMAILS doit lister au moins un email autorisé");
  }
}

const normalize = (email: string) => email.trim().toLowerCase();

export default class EmailAllowlist {
  private readonly emails: ReadonlySet<string>;

  private constructor(emails: string[]) {
    this.emails = new Set(emails);
  }

  static fromEnv(raw: string | undefined): EmailAllowlist {
    const emails = (raw ?? "").split(",").map(normalize).filter(Boolean);
    if (emails.length === 0) {
      throw new AllowedEmailsMissingError();
    }
    return new EmailAllowlist(emails);
  }

  allows(email: string | undefined): boolean {
    return email !== undefined && this.emails.has(normalize(email));
  }
}
