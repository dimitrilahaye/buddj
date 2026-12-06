export default interface UpdateExpenseCommand {
  monthId: string;
  originalWeeklyId: string;
  newWeeklyId: string;
  expenseId: string;
  label: string;
  amount: number;
  /** Jour calendaire "YYYY-MM-DD" ; inchangé si absent */
  date?: string;
}
