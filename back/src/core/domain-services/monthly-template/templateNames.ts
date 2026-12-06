function normalizeTemplateName(name: string): string {
  return name.trim().toLocaleLowerCase("fr");
}

export function isSameTemplateName(a: string, b: string): boolean {
  return normalizeTemplateName(a) === normalizeTemplateName(b);
}
