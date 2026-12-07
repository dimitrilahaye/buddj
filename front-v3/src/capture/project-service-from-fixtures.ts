import type { ProjectService } from '../application/project/project-service.js';
import type { ProjectView } from '../application/project/project-view.js';

function readOnly(): never {
  throw new Error('Lecture seule : les captures d’écran ne modifient pas les projets');
}

/**
 * Projets figés pour les captures d’écran : lecture seule, les écritures échouent.
 */
export function createProjectServiceFromFixtures({ projects }: { projects: ProjectView[] }): ProjectService {
  return {
    async getAllByCategory({ category }) {
      return projects.filter((p) => p.category === category).map((p) => ({ ...p }));
    },
    create: async () => readOnly(),
    update: async () => readOnly(),
    addAmount: async () => readOnly(),
    rollback: async () => readOnly(),
    reApply: async () => readOnly(),
    remove: async () => readOnly(),
  };
}
