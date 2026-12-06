import type { TemplateService } from './template-service.js';
import type { TemplateView } from './template-view.js';

export type CreateTemplateUseCase = () => Promise<TemplateView>;

export function createCreateTemplate({ templateService }: { templateService: TemplateService }): CreateTemplateUseCase {
  return () => templateService.createTemplate();
}
