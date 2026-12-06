import { Router } from "express";
import CreateMonthlyTemplate from "../../../../core/usecases/monthly-template/CreateMonthlyTemplate.js";

type CreateMonthlyTemplateDeps = {
  usecase: CreateMonthlyTemplate;
};

function createMonthlyTemplate(
  router: Router,
  { usecase }: CreateMonthlyTemplateDeps
) {
  return router.post("/monthly-templates", async (req, res, next) => {
    try {
      const template = await usecase.execute();
      res.status(201).send({ success: true, data: template });
    } catch (e) {
      next(e);
    }
  });
}

export { createMonthlyTemplate };
