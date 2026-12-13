import express, {
  Express,
  NextFunction,
  Request,
  Response,
  Router,
} from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import cookieSession from "cookie-session";
import passport from "passport";
import errorHandler, { UNEXPECTED_ERROR_MESSAGE } from "./errorHandler.js";
import routes from "./routes/index.js";
import { csrfGuard } from "./middleware/csrf-guard.js";
import { securityHeaders } from "./middleware/security-headers.js";
import { EMAIL_NOT_ALLOWED } from "../../providers/auth/passport-provider.js";
import { Deps } from "../../ioc/index.js";

declare global {
  namespace Express {
    interface Request {
      // @ts-ignore
      user: User;
    }

    interface User {
      googleId: string;
      name: string;
      email: string;
      sessionVersion?: number;
    }
  }
}

type Vars = {
  nodeEnv: string;
  port: number;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string;
  sessionSecret: string;
  frontUrl: string[];
  frontRedirectUrl: string;
  dbUrl: string;
  dbPort: number;
  dbUser: string;
  dbPassword: string;
  dbName: string;
  template: any;
};

type SetupPassport = (api: Express) => void;

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 365;

function buildApi(
  envVars: Vars,
  setupPassport: SetupPassport,
  dependencies: Deps
) {
  const api = express();

  api.disable("x-powered-by");
  api.use(securityHeaders);

  api.use(csrfGuard(envVars.frontUrl));
  api.use(express.json());
  api.use(
    cors({
      origin: envVars.frontUrl,
      credentials: true,
    })
  );
  if (envVars.nodeEnv === "production") {
    api.set("trust proxy", 1);
  }

  api.use(
    cookieSession({
      secret: envVars.sessionSecret,
      // Glissant : renouvelé à chaque premier passage de la journée (voir plus bas).
      maxAge: SESSION_MAX_AGE_MS,
      secure: envVars.nodeEnv === "production",
      sameSite: ["development", "test"].includes(envVars.nodeEnv as string)
        ? true
        : "none",
      name: "mkapi",
      httpOnly: true,
      // @ts-ignore
      proxy: envVars.nodeEnv === "production",
    })
  );

  // register regenerate & save after the cookieSession middleware initialization
  api.use(function (request, response, next) {
    if (request.session && !request.session.regenerate) {
      request.session.regenerate = (cb: any) => {
        cb();
      };
    }
    if (request.session && !request.session.save) {
      request.session.save = (cb: any) => {
        cb();
      };
    }
    next();
  });

  // Connexions : 20 requêtes par IP et par quart d'heure, une connexion en consomme deux (aller + callback).
  api.use(
    "/auth",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 20,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { success: false, message: "Trop de tentatives, réessayez dans quelques minutes" },
    })
  );

  setupPassport(api);

  // Session glissante : tant que l'app est ouverte au moins une fois par an, pas de reconnexion.
  // Ne modifier la session qu'une fois par jour évite de renvoyer le cookie à chaque requête.
  api.use(function (req, res, next) {
    if (req.user && req.session) {
      req.session.renewedOn = dependencies.dateProvider.getNow().toISOString().slice(0, 10);
    }
    next();
  });

  // Seules routes accessibles sans session : montées avant isLoggedIn, sans comparaison de chemin.
  const publicRouter: Router = Router();

  publicRouter.get("/health", (req, res) => {
    const data = {
      uptime: process.uptime(),
      message: "Ok",
      date: dependencies.dateProvider.getNow(),
    };

    res.status(200).send(data);
  });

  const allowedRedirectOrigins = envVars.frontUrl.map((url) =>
    url.replace(/\/$/, "")
  );

  const isValidRedirectUrl = (urlToCheck: string): boolean => {
    try {
      const origin = new URL(urlToCheck).origin.replace(/\/$/, "");
      return allowedRedirectOrigins.some((allowed) => origin === allowed);
    } catch {
      return false;
    }
  };

  // Pas d'accès hors ligne : le back ne rappelle jamais Google, la session tient par son propre cookie.
  publicRouter.get("/auth/google", (req: Request, res: Response, next: NextFunction) => {
    const returnTo = req.query.returnTo as string | undefined;
    const authOptions: { scope: string[]; state?: string } = {
      scope: envVars.scopes.split(" "),
    };
    if (returnTo && isValidRedirectUrl(returnTo)) {
      authOptions.state = returnTo;
    }
    passport.authenticate("google", authOptions)(req, res, next);
  });
  publicRouter.get(
    "/auth/google/callback",
    (req: Request, res: Response, next: NextFunction) => {
      passport.authenticate(
        "google",
        (
          err: Error | null,
          user: Express.User | false,
          info?: { message?: string }
        ) => {
          if (err) return next(err);
          if (!user && info?.message === EMAIL_NOT_ALLOWED) {
            return res.status(403).json({
              success: false,
              message: "Ce compte Google n'est pas autorisé",
            });
          }
          if (!user) return res.redirect("/");
          req.logIn(user, (loginErr) => {
            if (loginErr) return next(loginErr);
            const stateReturnTo = req.query.state as string | undefined;
            const redirectUrl =
              stateReturnTo && isValidRedirectUrl(stateReturnTo)
                ? stateReturnTo
                : envVars.frontRedirectUrl;
            return res.redirect(redirectUrl);
          });
        }
      )(req, res, next);
    }
  );

  api.use(publicRouter);

  const isLoggedIn = (req: Request, res: Response, next: NextFunction) => {
    if (req.user) {
      next();
    } else {
      res.sendStatus(401);
    }
  };

  const router: Router = Router();

  router.post("/auth/logout", isLoggedIn, async function (req, res, next) {
    // Déconnexion partout : les cookies de tous les appareils portent désormais une version périmée.
    try {
      await dependencies.userRepository.incrementSessionVersion(req.user.googleId);
    } catch (err) {
      return next(err);
    }
    req.logout(function (err) {
      if (err) return next(err);
      res.status(200).send({});
    });
  });

  api.use(isLoggedIn);

  api.use(
    routes.month.deleteMonth(router, {
      deleteMonthUsecase: dependencies.deleteMonthUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.deleteMonthDeserializer,
    })
  );
  api.use(
    routes.month.getArchivedMonths(router, {
      getArchivedMonthsUsecase: dependencies.getArchivedMonthsUsecase,
      monthDto: dependencies.monthDto,
    })
  );
  api.use(
    routes.month.addOutflow(router, {
      addOutflowUsecase: dependencies.addOutflowUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.addOutflowDeserializer,
    })
  );
  api.use(
    routes.month.addBudget(router, {
      usecase: dependencies.addBudgetUsecase,
      dto: dependencies.monthDto,
      deserializer: dependencies.addBudgetDeserializer,
    })
  );
  api.use(
    routes.month.updateBudget(router, {
      usecase: dependencies.updateBudgetUsecase,
      dto: dependencies.monthDto,
      deserializer: dependencies.updateBudgetDeserializer,
    })
  );
  api.use(
    routes.month.removeBudget(router, {
      usecase: dependencies.removeBudgetUsecase,
      dto: dependencies.monthDto,
    })
  );
  api.use(
    routes.month.deleteOutflow(router, {
      deleteOutflowUsecase: dependencies.deleteOutflowUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.deleteOutflowDeserializer,
    })
  );
  api.use(
    routes.month.deleteExpense(router, {
      deleteExpenseUsecase: dependencies.deleteExpenseUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.deleteExpenseDeserializer,
    })
  );
  api.use(
    routes.month.unarchiveMonth(router, {
      unarchiveMonthUsecase: dependencies.unarchiveMonthUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.unarchiveMonthDeserializer,
    })
  );
  api.use(
    routes.month.archiveMonth(router, {
      archiveMonthUsecase: dependencies.archiveMonthUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.archiveMonthDeserializer,
    })
  );
  api.use(
    routes.month.correctCurrentBalance(router, {
      usecase: dependencies.correctCurrentBalanceUsecase,
      dto: dependencies.monthDto,
      deserializer: dependencies.correctCurrentBalanceDeserializer,
    })
  );
  api.use(
    routes.month.manageOutflowsChecking(router, {
      manageOutflowsCheckingUsecase: dependencies.manageOutflowsCheckingUsecase,
      monthDto: dependencies.monthDto,
      deserializer: dependencies.manageOutflowCheckingDeserializer,
    })
  );
  api.use(
    routes.month.manageExpensesChecking(router, {
      manageExpensesCheckingUsecase: dependencies.manageExpensesCheckingUsecase,
      deserializer: dependencies.manageExpenseCheckingDeserializer,
    })
  );
  api.use(
    routes.month.addWeeklyExpense(router, {
      addWeeklyExpenseUsecase: dependencies.addWeeklyExpenseUsecase,
      deserializer: dependencies.addWeeklyExpenseDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.updateMonthlyTemplate(router, {
      usecase: dependencies.updateMonthlyTemplateUsecase,
      deserializer: dependencies.updateMonthlyTemplateDeserializer,
    })
  );
  api.use(
    routes.month.getPendingDebits(router, {
      usecase: dependencies.getPendingDebitsUsecase,
    })
  );
  api.use(
    routes.monthlyTemplate.createMonthlyTemplate(router, {
      usecase: dependencies.createMonthlyTemplateUsecase,
    })
  );
  api.use(
    routes.monthlyTemplate.duplicateMonthlyTemplate(router, {
      usecase: dependencies.duplicateMonthlyTemplateUsecase,
      deserializer: dependencies.duplicateMonthlyTemplateDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.deleteMonthlyTemplate(router, {
      usecase: dependencies.deleteMonthlyTemplateUsecase,
      deserializer: dependencies.deleteMonthlyTemplateDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.deleteMonthlyOutflow(router, {
      usecase: dependencies.deleteMonthlyOutflowUsecase,
      deserializer: dependencies.deleteMonthlyOutflowDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.deleteMonthlyBudget(router, {
      usecase: dependencies.deleteMonthlyBudgetUsecase,
      deserializer: dependencies.deleteMonthlyBudgetDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.getAllMonthlyTemplates(router, {
      usecase: dependencies.getAllMonthlyTemplatesUsecase,
    })
  );
  api.use(
    routes.month.getUnarchivedMonths(router, {
      getUnarchivedMonthsUsecase: dependencies.getUnarchivedMonthsUsecase,
    })
  );
  api.use(
    routes.month.createNewMonth(router, {
      createNewMonthUsecase: dependencies.createNewMonthUsecase,
      deserializer: dependencies.monthCreationDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.addMonthlyOutflow(router, {
      usecase: dependencies.addMonthlyOutflowUsecase,
      deserializer: dependencies.addMonthlyOutflowDeserializer,
    })
  );
  api.use(
    routes.monthlyTemplate.addMonthlyBudget(router, {
      usecase: dependencies.addMonthlyBudgetUsecase,
      deserializer: dependencies.addMonthlyBudgetDeserializer,
    })
  );
  api.use(
    routes.month.transferBalanceIntoMonth(router, {
      transferBalanceIntoMonthUsecase:
        dependencies.transferBalanceIntoMonthUsecase,
      deserializer: dependencies.transferBalanceIntoMonthDeserializer,
      monthDto: dependencies.monthDto,
    })
  );
  api.use(
    routes.yearlySaving.getYearlyOutflows(router, {
      getYearlyOutflows: dependencies.getYearlyOutflowsUsecase,
      yearlyOutflowsDto: dependencies.yearlyOutflowsDto,
    })
  );
  api.use(
    routes.yearlySaving.addYearlyOutflow(router, {
      addYearlyOutflow: dependencies.addYearlyOutflowUsecase,
      deserializer: dependencies.addYearlyOutflowDeserializer,
      yearlyOutflowsDto: dependencies.yearlyOutflowsDto,
    })
  );
  api.use(
    routes.yearlySaving.removeYearlyOutflow(router, {
      removeYearlyOutflow: dependencies.removeYearlyOutflowUsecase,
      deserializer: dependencies.removeYearlyOutflowDeserializer,
      yearlyOutflowsDto: dependencies.yearlyOutflowsDto,
    })
  );
  api.use(
    routes.project.getAllProjectsByCategory(router, {
      usecase: dependencies.getAllProjectsByCategoryUsecase,
      dto: dependencies.projectDto,
    })
  );
  api.use(
    routes.project.addAmountProject(router, {
      usecase: dependencies.addAmountProjectUsecase,
      dto: dependencies.projectDto,
    })
  );
  api.use(
    routes.project.createProject(router, {
      usecase: dependencies.createProjectUsecase,
      dto: dependencies.projectDto,
    })
  );
  api.use(
    routes.project.reApplyProject(router, {
      usecase: dependencies.reApplyProjectUsecase,
      dto: dependencies.projectDto,
    })
  );
  api.use(
    routes.project.rollbackProject(router, {
      usecase: dependencies.rollbackProjectUsecase,
      dto: dependencies.projectDto,
    })
  );
  api.use(
    routes.project.removeProject(router, {
      usecase: dependencies.removeProjectUsecase,
    })
  );
  api.use(
    routes.project.updateProject(router, {
      usecase: dependencies.updateProjectUsecase,
      dto: dependencies.projectDto,
    })
  );

  api.use(
    routes.spendingTracker.getSpendingTracker(router, {
      usecase: dependencies.getSpendingTrackerUsecase,
      dto: dependencies.spendingTrackerDto,
      deserializer: dependencies.getSpendingTrackerDeserializer,
    })
  );

  api.use(
    routes.labelSuggestion.suggestLabels(router, {
      usecase: dependencies.suggestLabelsUsecase,
      deserializer: dependencies.suggestLabelsDeserializer,
    })
  );

  api.use(
    routes.savingsAccount.getSavingsAccounts(router, {
      usecase: dependencies.getSavingsAccountsUsecase,
      dto: dependencies.savingsAccountDto,
    })
  );
  api.use(
    routes.savingsAccount.addSavingsAccountOperation(router, {
      usecase: dependencies.addSavingsAccountOperationUsecase,
      dto: dependencies.savingsAccountDto,
      deserializer: dependencies.addSavingsAccountOperationDeserializer,
    })
  );
  api.use(
    routes.savingsAccount.updateSavingsAccountOperation(router, {
      usecase: dependencies.updateSavingsAccountOperationUsecase,
      dto: dependencies.savingsAccountDto,
      deserializer: dependencies.updateSavingsAccountOperationDeserializer,
    })
  );
  api.use(
    routes.savingsAccount.deleteSavingsAccountOperation(router, {
      usecase: dependencies.deleteSavingsAccountOperationUsecase,
      dto: dependencies.savingsAccountDto,
      deserializer: dependencies.deleteSavingsAccountOperationDeserializer,
    })
  );
  api.use(
    routes.savingsAccount.getSavingsAccountTracker(router, {
      usecase: dependencies.getSavingsAccountTrackerUsecase,
      dto: dependencies.savingsAccountTrackerDto,
      deserializer: dependencies.getSavingsAccountTrackerDeserializer,
    })
  );

  api.use(
    routes.overviewSimulation.getOverviewSimulations(router, {
      usecase: dependencies.getOverviewSimulationsUsecase,
      dto: dependencies.overviewSimulationDto,
    })
  );
  api.use(
    routes.overviewSimulation.createOverviewSimulation(router, {
      usecase: dependencies.createOverviewSimulationUsecase,
      dto: dependencies.overviewSimulationDto,
    })
  );
  api.use(
    routes.overviewSimulation.updateOverviewSimulation(router, {
      usecase: dependencies.updateOverviewSimulationUsecase,
      dto: dependencies.overviewSimulationDto,
    })
  );
  api.use(
    routes.overviewSimulation.removeOverviewSimulation(router, {
      usecase: dependencies.removeOverviewSimulationUsecase,
    })
  );

  api.use(
    routes.month.updateExpense(router, {
      updateExpenseUsecase: dependencies.updateExpenseUsecase,
      monthDto: dependencies.monthDto,
    })
  );

  api.use(
    routes.month.updateOutflow(router, {
      usecase: dependencies.updateOutflowUsecase,
      dto: dependencies.monthDto,
      deserializer: dependencies.updateOutflowDeserializer,
    })
  );

  api.use(
    routes.monthlyTemplate.updateMonthlyOutflow(router, {
      usecase: dependencies.updateMonthlyOutflowUsecase,
      deserializer: dependencies.updateMonthlyOutflowDeserializer,
    })
  );

  api.use(
    routes.monthlyTemplate.updateMonthlyBudget(router, {
      usecase: dependencies.updateMonthlyBudgetUsecase,
      deserializer: dependencies.updateMonthlyBudgetDeserializer,
    })
  );

  api.use(
    routes.yearlySaving.updateYearlyOutflow(router, {
      updateYearlyOutflow: dependencies.updateYearlyOutflowUsecase,
      deserializer: dependencies.updateYearlyOutflowDeserializer,
      yearlyOutflowsDto: dependencies.yearlyOutflowsDto,
    })
  );

  router.get("/me", isLoggedIn, async (req, res) => {
    try {
      res.send(req.user);
    } catch (e: unknown) {
      console.error(500, e);
      res.status(500).json({ success: false, message: UNEXPECTED_ERROR_MESSAGE });
    }
  });

  api.use(router);
  api.use(errorHandler);

  const PORT = envVars.port || 8080;
  const server = api.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  return server;
}

export default buildApi;
