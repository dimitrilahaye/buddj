import { Router } from "express";
import DeleteMonthlyTemplate from "../../../../core/usecases/monthly-template/DeleteMonthlyTemplate.js";
import { DeleteMonthlyTemplateDeserializer } from "../../deserializers/monthly-template/deleteMonthlyTemplate.js";

type DeleteMonthlyTemplateDeps = {
  usecase: DeleteMonthlyTemplate;
  deserializer: DeleteMonthlyTemplateDeserializer;
};

function deleteMonthlyTemplate(
  router: Router,
  { usecase, deserializer }: DeleteMonthlyTemplateDeps
) {
  return router.delete("/monthly-templates/:id", async (req, res, next) => {
    try {
      const command = deserializer(req.params);
      const templates = await usecase.execute(command);
      res.status(200).send({ success: true, data: templates });
    } catch (e) {
      next(e);
    }
  });
}

export { deleteMonthlyTemplate };
