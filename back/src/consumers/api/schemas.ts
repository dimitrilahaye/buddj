import { z, ZodSchema } from "zod";
import RequestValidationError from "./errors/DeserializationError.js";
import _ from "lodash";

function validSchema<T extends ZodSchema>(
  schema: T,
  data: unknown
): z.infer<T> {
  const parsedData = schema.safeParse(data);
  if (!parsedData.success) {
    const [firstError] = parsedData.error.issues;
    console.error(parsedData.error.issues);
    throw new RequestValidationError("", firstError.message);
  }

  return parsedData.data;
}

const uuidSchema = (message?: string) =>
  z.string().uuid({ message: message ?? "L'UUID n'est pas valide" });
const _dateSchema = (message: string) =>
  z
    .string()
    .refine(
      (val) =>
        _.isDate(new Date(val)) && new Date(val).toString() !== "Invalid Date",
      { message }
    );

const dateSchema = (message?: string) =>
  _dateSchema(message).transform((val) => new Date(val));

const projectCategorySchema = z
  .string()
  .regex(/^[a-z]+$/, "La catégorie n'est pas valide");

const updateProjectSchema = z.object({
  name: z.string({ message: "Le nom n'est pas valide" }).optional(),
  target: z.number({ message: "L'objectif n'est pas valide" }).optional(),
});

const addProjectSchema = z.object({
  name: z.string({ message: "Le nom n'est pas valide" }),
  target: z.number({ message: "L'objectif' n'est pas valide" }),
  category: projectCategorySchema,
});

const addAmountProjectSchema = z.object({
  amount: z.number({ message: "Le montant n'est pas valide" }),
});

const outflowCreationSchema = z.object({
  label: z.string({ message: "Le label est obligatoire" }),
  amount: z.number({ message: "Le montant est obligatoire" }),
  pendingFrom: dateSchema().optional().nullable(),
  isYearly: z.boolean().optional(),
});

const expenseCreationSchema = z.object({
  label: z.string({ message: "Le label est obligatoire" }),
  amount: z.number({ message: "Le montant est obligatoire" }),
  date: dateSchema("La date est obligatoire"),
});

const budgetCreationSchema = z.object({
  name: z.string({ message: "Le nom est obligatoire" }),
  pendingFrom: dateSchema().optional().nullable(),
  isYearly: z.boolean().optional(),
  initialBalance: z.number({
    message: "Le solde initial est obligatoire",
  }),
  expenses: z.array(expenseCreationSchema).default([]).optional(),
});

const monthCreationSchema = z.object({
  month: dateSchema("La date est obligatoire"),
  startingBalance: z.number({
    message: "Le solde initial est obligatoire",
  }),
  outflows: z.array(outflowCreationSchema).default([]),
  weeklyBudgets: z.array(budgetCreationSchema).default([]),
});

const simulationMonthSchema = z
  .number({ message: "Le mois n'est pas valide" })
  .int({ message: "Le mois n'est pas valide" })
  .min(0, { message: "Le mois n'est pas valide" })
  .max(11, { message: "Le mois n'est pas valide" });

const overviewSimulationLineSchema = z.object({
  id: z.string().min(1, { message: "L'id de la ligne est obligatoire" }),
  kind: z.enum(["charge", "budget"], {
    message: "Le type de ligne n'est pas valide",
  }),
  origin: z.enum(["template", "annual", "added"], {
    message: "L'origine de la ligne n'est pas valide",
  }),
  label: z.string({ message: "Le libellé est obligatoire" }),
  amount: z.number({ message: "Le montant n'est pas valide" }),
  months: z.array(simulationMonthSchema),
  monthAmounts: z.array(
    z.object({
      month: simulationMonthSchema,
      amount: z.number({ message: "Le montant n'est pas valide" }),
    })
  ),
});

const overviewSimulationContentSchema = z.object({
  name: z.string({ message: "Le nom est obligatoire" }),
  salary: z.number({ message: "Le salaire n'est pas valide" }),
  lines: z.array(overviewSimulationLineSchema),
  exclusions: z.array(
    z.object({
      lineId: z.string().min(1, { message: "L'id de la ligne est obligatoire" }),
      month: simulationMonthSchema,
    })
  ),
});

const overviewSimulationCreationSchema = overviewSimulationContentSchema.extend({
  templateName: z.string().nullable(),
});

export {
  validSchema,
  monthCreationSchema,
  uuidSchema,
  updateProjectSchema,
  addProjectSchema,
  addAmountProjectSchema,
  projectCategorySchema,
  overviewSimulationContentSchema,
  overviewSimulationCreationSchema,
};
