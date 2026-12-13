import { afterEach, before } from "mocha";
import expect from "../../../../test-helpers.js";
import { clearDB } from "../../test-helpers.js";
import IdProvider from "../../../../../providers/IdProvider.js";
import TypeormLabelUsageRepository from "../../../../../providers/persistence/repositories/LabelUsageRepository.js";
import TypeormTrackedSpendingRepository from "../../../../../providers/persistence/repositories/TrackedSpendingRepository.js";
import TypeOrmYearlyOutflowRepository from "../../../../../providers/persistence/repositories/YearlyOutflowRepository.js";
import Month from "../../../../../core/models/month/Month.js";
import Account from "../../../../../core/models/month/account/Account.js";
import AccountOutflow from "../../../../../core/models/month/account/AccountOutflow.js";
import WeeklyBudget from "../../../../../core/models/month/account/WeeklyBudget.js";
import WeeklyExpense from "../../../../../core/models/month/account/WeeklyExpense.js";
import TrackedSpending, {
  TrackedSpendingKind,
} from "../../../../../core/models/spending-tracker/TrackedSpending.js";
import YearlyOutflow from "../../../../../core/models/yearly-outflows/YearlyOutflow.js";
import YearlyBudget from "../../../../../core/models/yearly-outflows/YearlyBudget.js";
import { insertUnarchivedMonth } from "../../../../utils/persistence/seeds/MonthSeeds.js";
import { MonthlyTemplateDao } from "../../../../../providers/persistence/entities/MonthlyTemplate.js";
import { MonthlyOutflowTemplateDao } from "../../../../../providers/persistence/entities/MonthlyOutflowTemplate.js";
import { MonthlyBudgetTemplateDao } from "../../../../../providers/persistence/entities/MonthlyBudgetTemplate.js";

const repository = new TypeormLabelUsageRepository();
const trackedSpendingRepository = new TypeormTrackedSpendingRepository();
const yearlyOutflowRepository = new TypeOrmYearlyOutflowRepository();
const idProvider = new IdProvider();

function tracked(
  kind: TrackedSpendingKind,
  sourceId: string,
  label: string,
  occurredAt: string
) {
  return new TrackedSpending({
    id: idProvider.get(),
    kind,
    sourceId,
    label,
    amount: 10,
    occurredAt: new Date(occurredAt),
  });
}

describe("Integration | Providers | Persistence | Repositories | LabelUsageRepository", function () {
  before(async () => {
    await clearDB();
  });

  afterEach(async () => {
    await clearDB();
  });

  it("sugg-12 should gather the labels of every source and count a checked line once", async function () {
    // given : un mois avec une charge non cochée, une charge cochée et une dépense cochée
    const checkedOutflowId = idProvider.get();
    const checkedExpenseId = idProvider.get();
    await insertUnarchivedMonth(
      new Month({
        id: idProvider.get(),
        date: new Date("2026-11-01T00:00:00.000Z"),
        account: new Account({
          id: idProvider.get(),
          startingBalance: 2000,
          outflows: [
            new AccountOutflow({ id: idProvider.get(), label: "🏠 Loyer", amount: 800 }),
            new AccountOutflow({
              id: checkedOutflowId,
              label: "📱 Forfait",
              amount: 20,
              isChecked: true,
              checkedAt: new Date("2026-11-05T00:00:00.000Z"),
            }),
          ],
          weeklyBudgets: [
            new WeeklyBudget({
              id: idProvider.get(),
              name: "Semaine 1",
              initialBalance: 200,
              expenses: [
                new WeeklyExpense({
                  id: checkedExpenseId,
                  label: "🛒 Courses",
                  amount: 50,
                  date: new Date("2026-11-10T00:00:00.000Z"),
                  isChecked: true,
                  checkedAt: new Date("2026-11-10T00:00:00.000Z"),
                }),
              ],
            }),
          ],
        }),
      })
    );
    // le journal suit les lignes cochées, et garde celles d'un mois supprimé
    await trackedSpendingRepository.save(
      tracked("outflow", checkedOutflowId, "📱 Forfait", "2026-11-05T00:00:00.000Z")
    );
    await trackedSpendingRepository.save(
      tracked("expense", checkedExpenseId, "🛒 Courses", "2026-11-10T00:00:00.000Z")
    );
    await trackedSpendingRepository.save(
      tracked("expense", idProvider.get(), "🛒 Courses", "2026-10-03T00:00:00.000Z")
    );
    // les modèles mensuels et les charges annuelles, sans date d'usage
    const template = await MonthlyTemplateDao.create({
      id: idProvider.get(),
      name: "Template",
      isDefault: true,
    }).save();
    await MonthlyOutflowTemplateDao.create({
      id: idProvider.get(),
      label: "💡 Électricité",
      amount: 60,
      monthlyTemplateId: template.id,
    }).save();
    await MonthlyBudgetTemplateDao.create({
      id: idProvider.get(),
      name: "Semaine 2",
      initialBalance: 200,
      monthlyTemplateId: template.id,
    }).save();
    await yearlyOutflowRepository.add(
      new YearlyOutflow({ id: idProvider.get(), label: "🚗 Assurance auto", amount: 400, month: 3 })
    );
    await yearlyOutflowRepository.add(
      new YearlyBudget({ id: idProvider.get(), name: "🎁 Noël", initialBalance: 300, month: 12 })
    );

    // when
    const usages = await repository.findAll();

    // then
    expect(usages).to.have.deep.members([
      { label: "🏠 Loyer", count: 1, lastUsedAt: new Date("2026-11-01T00:00:00.000Z") },
      { label: "📱 Forfait", count: 1, lastUsedAt: new Date("2026-11-05T00:00:00.000Z") },
      { label: "🛒 Courses", count: 2, lastUsedAt: new Date("2026-11-10T00:00:00.000Z") },
      { label: "💡 Électricité", count: 1, lastUsedAt: null },
      { label: "🚗 Assurance auto", count: 1, lastUsedAt: null },
    ]);
  });
});
