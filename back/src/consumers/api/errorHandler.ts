import { NextFunction, Request, Response } from "express";

export const UNEXPECTED_ERROR_MESSAGE =
  "Une erreur inattendue est survenue, veuillez réessayer";

const MALFORMED_JSON_MESSAGE = "Le corps de la requête n'est pas un JSON valide";

/** Erreur levée par express.json() quand le corps n'est pas un JSON valide */
function isMalformedJsonBody(error: Error) {
  return (error as Error & { type?: string }).type === "entity.parse.failed";
}

const errorHandler = (
  error: Error,
  request: Request,
  response: Response,
  next: NextFunction
) => {
  if (isMalformedJsonBody(error)) {
    console.error(400, error.message);
    response.status(400).json({ success: false, message: MALFORMED_JSON_MESSAGE });
    return;
  }
  let statusCode: number;
  switch (error.name) {
    case "UpdateExpenseCommandError":
    case "RequestValidationError":
      statusCode = 400;
      break;
    case "MonthNotFoundError":
    case "WeeklyBudgetNotFoundError":
    case "WeeklyExpenseNotFoundError":
    case "AccountOutflowNotFoundError":
    case "TransferableAccountNotFoundError":
    case "TransferableWeeklyBudgetNotFoundError":
    case "YearlySavingsIdDoesNotExistError":
    case "MonthlyTemplateDoesNotExistError":
    case "MonthlyOutflowTemplateNotFoundError":
    case "MonthlyBudgetTemplateNotFoundError":
    case "ProjectNotFoundError":
    case "SavingsAccountNotFoundError":
    case "SavingsAccountOperationNotFoundError":
    case "OverviewSimulationNotFoundError":
      statusCode = 404;
      break;
    case "AccountInitialBalanceError":
    case "MonthNotArchivedError":
    case "MonthAlreadyExistsError":
    case "WeeklyExpenseAmountError":
    case "AccountOutflowLabelCanNotBeEmptyError":
    case "AccountOutflowAmountMustBePositiveError":
    case "TransferBalanceIntoMonthError":
    case "TransferAmountMustBePositiveError":
    case "YearlySavingsAddError":
    case "YearlySavingLabelCanNotBeEmptyError":
    case "YearlySavingAmountMustBePositiveError":
    case "MonthlyTemplateNameCanNotBeEmptyError":
    case "MonthlyTemplateNameAlreadyUsedError":
    case "MonthlyOutflowTemplateLabelCanNotBeEmptyError":
    case "MonthlyBudgetTemplateNameCanNotBeEmptyError":
    case "MonthlyOutflowTemplateAmountMustBeGreaterThanZeroError":
    case "MonthlyBudgetTemplateInitialBalanceCanNotBeLessThanOneError":
    case "AccountBudgetNameCantBeEmptyError":
    case "AccountBudgetInitialBalanceMustBePositiveError":
    case "AccountBudgetBalanceCanNotBeNegativeError":
    case "YearlySavingTypeDoesNotExistError":
    case "AccountBudgetCanNotBeRemovedError":
    case "AddedInactiveLogError":
    case "AddedOlderLogError":
    case "ProjectNameCanNotBeEmptyError":
    case "ProjectTargetMustBePositiveError":
    case "ProjectAmountMustBePositiveError":
    case "UnknownCategoryError":
    case "SpendingTrackerRangeError":
    case "SpendingTrackerRangeTooLongError":
    case "SavingsAccountTrackerRangeTooLongError":
    case "SavingsAccountOperationAmountMustBePositiveError":
    case "SavingsAccountTrackerRangeError":
    case "OverviewSimulationNameCanNotBeEmptyError":
      statusCode = 422;
      break;
    default:
      statusCode = 500;
      break;
  }
  // Les erreurs inattendues (base, réseau, bugs) restent dans les logs serveur : leur message est interne.
  const isUnexpected = statusCode >= 500;
  console.error(statusCode, isUnexpected ? error : error.message);
  response.status(statusCode).json({
    success: false,
    message: isUnexpected ? UNEXPECTED_ERROR_MESSAGE : error.message,
  });
};

export default errorHandler;
