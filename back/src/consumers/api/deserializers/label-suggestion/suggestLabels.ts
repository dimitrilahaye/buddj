import { z } from "zod";
import SuggestLabelsCommand from "../../../../core/commands/SuggestLabelsCommand.js";
import { validSchema } from "../../schemas.js";

const suggestLabelsSchema = z.object({
  q: z
    .string({ message: "Le texte à compléter est obligatoire" })
    .max(100, { message: "Le texte à compléter ne doit pas dépasser 100 caractères" }),
});

export type SuggestLabelsDeserializer = (query: any) => SuggestLabelsCommand;

const deserializer: SuggestLabelsDeserializer = (query: any) => {
  const data = validSchema(suggestLabelsSchema, query);

  return { query: data.q };
};

export default deserializer;
