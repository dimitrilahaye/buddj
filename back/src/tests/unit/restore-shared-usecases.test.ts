/**
 * Hook racine, pas de test ici.
 *
 * Les tests de routes copient `deps` superficiellement puis remplacent `execute`
 * sur l'instance partagée du use-case. Sans ce hook, le stub resterait en place
 * pour les tests suivants et pourrait les faire passer à tort.
 * (Ce n'est pas dans setup.ts : il est chargé par require(), qui ne supporte pas
 * le top-level await de l'IoC.)
 */
import deps from "../../ioc/index.js";

const sharedDeps = deps as unknown as Record<string, { execute?: unknown }>;
const originalExecutes = new Map<string, unknown>();
for (const [key, value] of Object.entries(sharedDeps)) {
  if (key.endsWith("Usecase") && typeof value?.execute === "function") {
    originalExecutes.set(key, value.execute);
  }
}

afterEach(function () {
  for (const [key, execute] of originalExecutes) {
    sharedDeps[key].execute = execute;
  }
});
