import { afterEach } from "mocha";
import { clearDB } from "../../test-helpers.js";
import expect from "../../../../test-helpers.js";
import MonthlyTemplateRepository from "../../../../../providers/persistence/repositories/MonthlyTemplateRepository.js";
import {
  insertDefaultMonthlyTemplate,
  insertMonthlyBudgetTemplate,
  insertMonthlyOutflowTemplate,
  insertNonDefaultMonthlyTemplate,
} from "../../../../utils/persistence/seeds/MonthlyTemplateSeeds.js";
import MonthlyTemplate from "../../../../../core/models/monthly-template/MonthlyTemplate.js";
import MonthlyOutflowTemplate from "../../../../../core/models/monthly-template/MonthlyOutflowTemplate.js";
import MonthlyBudgetTemplate from "../../../../../core/models/monthly-template/MonthlyBudgetTemplate.js";
import { MonthlyTemplateDao } from "../../../../../providers/persistence/entities/MonthlyTemplate.js";
import { MonthlyOutflowTemplateDao } from "../../../../../providers/persistence/entities/MonthlyOutflowTemplate.js";
import { MonthlyBudgetTemplateDao } from "../../../../../providers/persistence/entities/MonthlyBudgetTemplate.js";

describe("Integration | Providers | Persistence | Repositories | MonthlyTemplateRepository", function () {
  afterEach(async () => {
    await clearDB();
  });

  describe("#getDefault", () => {
    describe("When there are not any default template", () => {
      it("should return null", async () => {
        // given
        await insertNonDefaultMonthlyTemplate();
        const repository = new MonthlyTemplateRepository();

        // when
        const template = await repository.getDefault();

        // then
        expect(template).to.be.null;
      });
    });

    describe("When there is a default template", () => {
      it("should return it", async () => {
        // given
        await insertDefaultMonthlyTemplate();
        const repository = new MonthlyTemplateRepository();

        // when
        const template = await repository.getDefault();

        // then
        expect(template).to.be.instanceOf(MonthlyTemplate);
      });
    });

    describe("#getAll", () => {
      describe("when there is not any templates", () => {
        it("should return an empty list", async () => {
          // given
          const repository = new MonthlyTemplateRepository();

          // when
          const templates = await repository.getAll();

          // then
          expect(templates).to.have.length(0);
        });
      });

      describe("when there are templates", () => {
        it("should return them", async () => {
          // given
          await insertDefaultMonthlyTemplate();
          await insertNonDefaultMonthlyTemplate();
          const repository = new MonthlyTemplateRepository();

          // when
          const templates = await repository.getAll();

          // then
          expect(templates).to.have.length(2);
        });
      });
    });

    describe("#getById", () => {
      describe("when template does not exist", () => {
        it("should return null", async () => {
          // given
          const repository = new MonthlyTemplateRepository();

          // when
          const template = await repository.getById(
            "6186fae7-8e54-4de2-bb68-17b7042bd813"
          );

          // then
          expect(template).to.be.null;
        });
      });

      describe("when template exists", () => {
        it("should return it", async () => {
          // given
          const template = await insertDefaultMonthlyTemplate();
          const repository = new MonthlyTemplateRepository();

          // when
          const foundTemplate = await repository.getById(template.id);

          // then
          if (foundTemplate === null) {
            expect.fail("foundTemplate should not be null");
            return;
          }
          expect(template.id).to.be.equal(foundTemplate.id);
        });
      });
    });

    describe("#save", () => {
      it("should udpate the template", async () => {
        // given
        const dao = await insertDefaultMonthlyTemplate();
        const repository = new MonthlyTemplateRepository();

        const template = dao.toDomain();
        template.updateName("new name");
        template.updateIsDefault(false);

        // when
        const updatedTemplate = await repository.save(template);

        // then
        expect(updatedTemplate.name).to.equal(template.name);
        expect(updatedTemplate.isDefault).to.equal(template.isDefault);
      });

      it("should remove the default status from the other templates", async () => {
        // given
        const previousDefault = await insertDefaultMonthlyTemplate();
        const dao = await insertNonDefaultMonthlyTemplate();
        const repository = new MonthlyTemplateRepository();

        const template = dao.toDomain();
        template.updateIsDefault(true);

        // when
        await repository.save(template);

        // then
        const defaults = await MonthlyTemplateDao.findBy({ isDefault: true });
        expect(defaults.map((t) => t.id)).to.deep.equal([template.id]);
        expect(defaults.map((t) => t.id)).not.to.include(previousDefault.id);
      });
    });
  
    describe("#delete", () => {
      it("should delete the template with its charges and budgets", async () => {
        // given
        const deleted = await insertNonDefaultMonthlyTemplate();
        await insertMonthlyOutflowTemplate(deleted.id);
        await insertMonthlyBudgetTemplate(deleted.id);
        const kept = await insertDefaultMonthlyTemplate();
        const keptOutflow = await insertMonthlyOutflowTemplate(kept.id);
        const repository = new MonthlyTemplateRepository();

        // when
        await repository.delete(deleted.id);

        // then
        expect(await MonthlyTemplateDao.findBy({ id: deleted.id })).to.have.length(0);
        expect(
          await MonthlyOutflowTemplateDao.findBy({ monthlyTemplateId: deleted.id })
        ).to.have.length(0);
        expect(
          await MonthlyBudgetTemplateDao.findBy({ monthlyTemplateId: deleted.id })
        ).to.have.length(0);
        const keptOutflows = await MonthlyOutflowTemplateDao.findBy({
          monthlyTemplateId: kept.id,
        });
        expect(keptOutflows.map((o) => o.id)).to.deep.equal([keptOutflow.id]);
      });
    });

    describe("#create", () => {
      it("should insert the template", async () => {
        // given
        const repository = new MonthlyTemplateRepository();
        const template = new MonthlyTemplate({
          id: "0b8a7c1e-2f43-4a7b-9e0d-1c2b3a4d5e6f",
          name: "Nouveau template",
          isDefault: false,
        });

        // when
        await repository.create(template);

        // then
        const found = await repository.getById(template.id);
        expect(found?.name).to.equal("Nouveau template");
        expect(found?.isDefault).to.be.false;
      });

      it("should insert the template lines", async () => {
        // given
        const repository = new MonthlyTemplateRepository();
        const template = new MonthlyTemplate({
          id: "0b8a7c1e-2f43-4a7b-9e0d-1c2b3a4d5e6f",
          name: "Hiver (copie)",
          isDefault: false,
          outflows: [
            new MonthlyOutflowTemplate({
              id: "1b8a7c1e-2f43-4a7b-9e0d-1c2b3a4d5e6f",
              label: "Loyer",
              amount: 800,
            }),
          ],
          budgets: [
            new MonthlyBudgetTemplate({
              id: "2b8a7c1e-2f43-4a7b-9e0d-1c2b3a4d5e6f",
              name: "Courses",
              initialBalance: 200,
            }),
          ],
        });

        // when
        await repository.create(template);

        // then
        const outflows = await MonthlyOutflowTemplateDao.findBy({
          monthlyTemplateId: template.id,
        });
        const budgets = await MonthlyBudgetTemplateDao.findBy({
          monthlyTemplateId: template.id,
        });
        expect(outflows.map((o) => o.toDomain())).to.deep.equal(template.outflows);
        expect(budgets.map((b) => b.toDomain())).to.deep.equal(template.budgets);
      });
    });
});
});
