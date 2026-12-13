import {WeeklyExpenseAmountError} from "../../../errors/WeeklyExpenseErrors.js";
import ParisCalendar from "../../spending-tracker/ParisCalendar.js";

export default class WeeklyExpense {
    id: string;
    amount: number;
    label: string;
    isChecked: boolean;
    checkedAt: Date | null;
    date: Date;

    constructor(props: {id: string, label: string, amount: number, date: Date, isChecked?: boolean, checkedAt?: Date | null}) {
        if (props.amount <= 0) {
            throw new WeeklyExpenseAmountError();
        }
        this.id = props.id;
        this.label = props.label;
        this.amount = props.amount;
        this.isChecked = props.isChecked ?? false;
        this.checkedAt = props.checkedAt ?? null;
        this.date = props.date;
    }

    /** Date la coche à sa première transition : recocher une dépense déjà cochée garde la date d'origine */
    check(checkedAt: Date) {
        if (!this.isChecked) {
            this.checkedAt = checkedAt;
        }
        this.isChecked = true;
    }

    uncheck() {
        this.isChecked = false;
        this.checkedAt = null;
    }

    updateAmount(amount: number) {
        if (amount <= 0) {
            throw new WeeklyExpenseAmountError();
        }
        this.amount = amount;
    }

    updateLabel(label: string) {
        this.label = label;
    }

    /** Déplace la dépense sur le jour donné (YYYY-MM-DD, heure de Paris) en gardant son heure. */
    moveToDay(day: string) {
        if (ParisCalendar.parisDayOf(this.date) === day) {
            return;
        }
        this.date = ParisCalendar.atTimeOfDayOf(day, this.date);
    }
}
