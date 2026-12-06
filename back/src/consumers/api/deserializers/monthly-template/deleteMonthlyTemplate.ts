import { DeleteMonthlyTemplateCommand } from "../../../../core/usecases/monthly-template/DeleteMonthlyTemplate.js";
import Koi from "../../validators/Koi.js";
import SerializationError from "../../errors/DeserializationError.js";

export type DeleteMonthlyTemplateDeserializer = (
  params: any
) => DeleteMonthlyTemplateCommand;

const deserializer: DeleteMonthlyTemplateDeserializer = (params: any) => {
  try {
    Koi.validate(params.id).uuid();
  } catch (e: any) {
    throw new SerializationError("deleteMonthlyTemplate", e.message);
  }

  return { id: params.id };
};

export default deserializer;
