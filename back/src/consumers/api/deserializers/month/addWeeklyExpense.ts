import AddWeeklyExpenseCommand from "../../../../core/commands/AddWeeklyExpenseCommand.js";
import Koi from "../../validators/Koi.js";
import SerializationError from "../../errors/DeserializationError.js";
import ParisCalendar from "../../../../core/models/spending-tracker/ParisCalendar.js";

export type AddWeeklyExpenseDeserializer = (
  params: any,
  body: any
) => AddWeeklyExpenseCommand;

const deserializer: AddWeeklyExpenseDeserializer = (params: any, body: any) => {
  try {
    Koi.validate(params.monthId).uuid();
    Koi.validate(params.weekId).uuid();
    Koi.validate(body.label).string();
    Koi.validate(body.amount).number();
    if (body.date !== undefined && !isCalendarDay(body.date)) {
      throw new Error(`[${body.date}] is not a YYYY-MM-DD day`);
    }
  } catch (e: any) {
    throw new SerializationError("addWeeklyExpense", e.message);
  }

  return {
    monthId: params.monthId,
    weeklyBudgetId: params.weekId,
    label: body.label,
    amount: body.amount,
    ...(body.date !== undefined ? { date: body.date } : {}),
  };
};

function isCalendarDay(value: unknown): boolean {
  return typeof value === "string" && ParisCalendar.isCalendarDay(value);
}

export default deserializer;
