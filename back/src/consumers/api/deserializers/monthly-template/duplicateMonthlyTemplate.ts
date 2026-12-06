import { DuplicateMonthlyTemplateCommand } from "../../../../core/usecases/monthly-template/DuplicateMonthlyTemplate.js";
import Koi from "../../validators/Koi.js";
import SerializationError from "../../errors/DeserializationError.js";

export type DuplicateMonthlyTemplateDeserializer = (
  params: any
) => DuplicateMonthlyTemplateCommand;

const deserializer: DuplicateMonthlyTemplateDeserializer = (params: any) => {
  try {
    Koi.validate(params.id).uuid();
  } catch (e: any) {
    throw new SerializationError("duplicateMonthlyTemplate", e.message);
  }

  return { id: params.id };
};

export default deserializer;
