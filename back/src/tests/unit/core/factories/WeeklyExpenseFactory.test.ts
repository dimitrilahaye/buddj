import sinon from "sinon";
import expect from "../../../test-helpers.js";
import WeeklyExpense from "../../../../core/models/month/account/WeeklyExpense.js";
import WeeklyExpenseFactory from "../../../../core/factories/WeeklyExpenseFactory.js";

describe("Unit | Core | Factories | WeeklyExpenseFactory", function () {
    describe("#create", function () {
        it("should give a weekly expense with right data", function () {
            // given
            const expenseDate = new Date('2024-01-01');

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
            const expense = factory.create(command, expenseDate);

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
        });

        it("should date the expense on the given Paris day at the current time", function () {
            // given 10:30 à Paris
            const idProvider = {
                get: sinon.stub<any, string>(),
            };
            idProvider.get.returns('uuid');
            const factory = new WeeklyExpenseFactory(idProvider);

            // when
            const expense = factory.create({ label: 'JOW', amount: 10, date: '2026-12-01' }, new Date('2026-12-06T09:30:00.000Z'));

            // then
            expect(expense.date).to.deep.equal(new Date('2026-12-01T09:30:00.000Z'));
        });
    });
});
