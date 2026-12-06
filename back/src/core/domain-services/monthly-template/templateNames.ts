function normalizeTemplateName(name: string): string {
  return name.trim().toLocaleLowerCase("fr");
}

export function isSameTemplateName(a: string, b: string): boolean {
  return normalizeTemplateName(a) === normalizeTemplateName(b);
}

export function nextAvailableTemplateName(
  baseName: string,
  takenNames: string[]
): string {
  const isTaken = (candidate: string) =>
    takenNames.some((name) => isSameTemplateName(name, candidate));
  if (!isTaken(baseName)) {
    return baseName;
  }
  let index = 2;
  while (isTaken(`${baseName} ${index}`)) {
    index += 1;
  }
  return `${baseName} ${index}`;
}

export function copyTemplateName(
  sourceName: string,
  takenNames: string[]
): string {
  const isTaken = (candidate: string) =>
    takenNames.some((name) => isSameTemplateName(name, candidate));
  const firstCopy = `${sourceName.trim()} (copie)`;
  if (!isTaken(firstCopy)) {
    return firstCopy;
  }
  let index = 2;
  while (isTaken(`${sourceName.trim()} (copie ${index})`)) {
    index += 1;
  }
  return `${sourceName.trim()} (copie ${index})`;
}
