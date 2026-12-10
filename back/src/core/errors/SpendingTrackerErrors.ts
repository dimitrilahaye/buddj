export class SpendingTrackerRangeError extends Error {
  constructor() {
    super("La date de début doit précéder la date de fin");
    this.name = "SpendingTrackerRangeError";
  }
}

export class SpendingTrackerRangeTooLongError extends Error {
  constructor() {
    super("La période demandée est trop longue pour ce découpage");
    this.name = "SpendingTrackerRangeTooLongError";
  }
}
