import { Router } from "express";
import GetPendingDebits from "../../../../core/usecases/month/GetPendingDebits.js";

type GetPendingDebitsDeps = {
  usecase: GetPendingDebits;
};

function getPendingDebits(router: Router, { usecase }: GetPendingDebitsDeps) {
  return router.get("/pending-debits", async (req, res, next) => {
    try {
      const pendingDebits = await usecase.execute();
      res.send({ success: true, data: pendingDebits });
    } catch (e) {
      next(e);
    }
  });
}

export { getPendingDebits };
