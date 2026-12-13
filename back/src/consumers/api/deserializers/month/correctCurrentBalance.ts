import { CorrectCurrentBalanceCommand } from "../../../../core/usecases/month/CorrectCurrentBalance.js";
import Koi from "../../validators/Koi.js";
import SerializationError from "../../errors/DeserializationError.js";

export type CorrectCurrentBalanceDeserializer = (
  params: any,
  body: any
) => CorrectCurrentBalanceCommand;

const deserializer: CorrectCurrentBalanceDeserializer = (
  params: any,
  body: any
) => {
  try {
    Koi.validate(params.monthId).uuid();
    Koi.validate(body.currentBalance).number();
  } catch (e: any) {
    throw new SerializationError("correctCurrentBalance", e.message);
  }

  return {
    monthId: params.monthId,
    currentBalance: body.currentBalance,
  };
};

export default deserializer;
