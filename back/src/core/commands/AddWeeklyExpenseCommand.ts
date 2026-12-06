export default interface AddWeeklyExpenseCommand {
    monthId: string;
    weeklyBudgetId: string;
    label: string;
    amount: number;
    /** Jour calendaire "YYYY-MM-DD" ; aujourd'hui si absent */
    date?: string;
}
