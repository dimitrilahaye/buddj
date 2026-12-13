import { Router } from "express";
import { MonthDtoBuilder } from "../../dtos/monthDto.js";
import CorrectCurrentBalance from "../../../../core/usecases/month/CorrectCurrentBalance.js";
import { CorrectCurrentBalanceDeserializer } from "../../deserializers/month/correctCurrentBalance.js";

type CorrectCurrentBalanceDeps = {
  usecase: CorrectCurrentBalance;
  deserializer: CorrectCurrentBalanceDeserializer;
  dto: MonthDtoBuilder;
};

function correctCurrentBalance(
  router: Router,
  { usecase, dto, deserializer }: CorrectCurrentBalanceDeps
) {
  return router.put(
    "/months/:monthId/current-balance",
    async (req, res, next) => {
      try {
        const { params, body } = req;
        const command = deserializer(params, body);
        const month = await usecase.execute(command);
        const data = dto(month);
        res.status(200).send({ success: true, data });
      } catch (e) {
        next(e);
      }
    }
  );
}

export { correctCurrentBalance };
