import type { TemplateService } from './template-service.js';
import type { TemplateView } from './template-view.js';

/** Renvoie les templates restants. */
export type DeleteTemplateUseCase = (input: { templateId: string }) => Promise<TemplateView[]>;

export function createDeleteTemplate({ templateService }: { templateService: TemplateService }): DeleteTemplateUseCase {
  return (input) => templateService.deleteTemplate(input);
}
