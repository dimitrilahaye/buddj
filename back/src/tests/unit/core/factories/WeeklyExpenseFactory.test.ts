import sinon from "sinon";
import expect, {Clock} from "../../../test-helpers.js";
import WeeklyExpense from "../../../../core/models/month/account/WeeklyExpense.js";
import WeeklyExpenseFactory from "../../../../core/factories/WeeklyExpenseFactory.js";

describe("Unit | Core | Factories | WeeklyExpenseFactory", function () {
    describe("#create", function () {
        it("should give a weekly expense with right data", function () {
            // given
            const expenseDate = new Date('2024-01-01');
            let clock = new Clock();
            clock.start(expenseDate);

            const idProvider = {
                get: sinon.stub<any, string>(),
            };
            idProvider.get.returns('uuid');

            const factory = new WeeklyExpenseFactory(idProvider);
            const command = {
                label: 'JOW',
                amount: 10,
            };

            // when
            const expense = factory.create(command);

            // then
            expect(expense).to.be.instanceof(WeeklyExpense);
            expect(expense).to.deep.equal({
                id: 'uuid',
                label: 'JOW',
                amount: 10,
                isChecked: false,
                checkedAt: null,
                date: expenseDate,
            });
            clock.restore();
        });

        it("should date the expense on the given Paris day at the current time", function () {
            // given 10:30 à Paris
            const clock = new Clock();
            clock.start(new Date('2026-12-06T09:30:00.000Z'));
            const idProvider = {
                get: sinon.stub<any, string>(),
            };
            idProvider.get.returns('uuid');
            const factory = new WeeklyExpenseFactory(idProvider);

            // when
            const expense = factory.create({ label: 'JOW', amount: 10, date: '2026-12-01' });

            // then
            expect(expense.date.getTime()).to.be.closeTo(new Date('2026-12-01T09:30:00.000Z').getTime(), 1000);
            clock.restore();
        });
    });
});
