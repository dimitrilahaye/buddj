import WeeklyExpense from "../models/month/account/WeeklyExpense.js";
import ParisCalendar from "../models/spending-tracker/ParisCalendar.js";
import IdProvider from "../ports/providers/IdProvider.js";

export default class WeeklyExpenseFactory {
    constructor(public readonly idProvider: IdProvider) {
    }

    create(command: any): WeeklyExpense {
        const now = new Date();
        return new WeeklyExpense({
            id: this.idProvider.get(),
            amount: command.amount,
            label: command.label,
            date: command.date ? ParisCalendar.atTimeOfDayOf(command.date, now) : now,
            isChecked: false,
        });
    }
}
