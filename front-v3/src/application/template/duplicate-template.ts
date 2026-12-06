import type { TemplateService } from './template-service.js';
import type { TemplateView } from './template-view.js';

export type DuplicateTemplateUseCase = (input: { templateId: string }) => Promise<TemplateView>;

export function createDuplicateTemplate({
  templateService,
}: {
  templateService: TemplateService;
}): DuplicateTemplateUseCase {
  return (input) => templateService.duplicateTemplate(input);
}
