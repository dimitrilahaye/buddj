import { Router } from "express";
import DuplicateMonthlyTemplate from "../../../../core/usecases/monthly-template/DuplicateMonthlyTemplate.js";
import { DuplicateMonthlyTemplateDeserializer } from "../../deserializers/monthly-template/duplicateMonthlyTemplate.js";

type DuplicateMonthlyTemplateDeps = {
  usecase: DuplicateMonthlyTemplate;
  deserializer: DuplicateMonthlyTemplateDeserializer;
};

function duplicateMonthlyTemplate(
  router: Router,
  { usecase, deserializer }: DuplicateMonthlyTemplateDeps
) {
  return router.post(
    "/monthly-templates/:id/duplicate",
    async (req, res, next) => {
      try {
        const command = deserializer(req.params);
        const template = await usecase.execute(command);
        res.status(201).send({ success: true, data: template });
      } catch (e) {
        next(e);
      }
    }
  );
}

export { duplicateMonthlyTemplate };
