import expect from "../../../test-helpers.js";
import UpdateExpenseCommand from "../../../../consumers/api/commands/UpdateExpenseCommand.js";
import UpdateExpenseCommandError from "../../../../consumers/api/errors/UpdateExpenseCommandError.js";

describe("Unit | Consumers | Commands | UpdateExpenseCommand", function () {
    const params = {
        monthId: "3464842b-2f11-4a9b-ac9a-8c8ce2c4ac88",
        weeklyId: "3464842b-2f11-4a9b-ac9a-8c8ce2c4ac88",
        expenseId: "3464842b-2f11-4a9b-ac9a-8c8ce2c4ac88",
    };
    const body = {
        newWeeklyId: "3464842b-2f11-4a9b-ac9a-8c8ce2c4ac88",
        label: "JOW",
        amount: 10
    };

    it("should return a right command", async function () {
        // when
        const command = UpdateExpenseCommand.toCommand(params, body);

        // then
        expect(command).instanceof(UpdateExpenseCommand);
    });

    it("should carry the given day", async function () {
        // when
        const command = UpdateExpenseCommand.toCommand(params, {...body, date: "2026-12-01"});

        // then
        expect(command.date).to.equal("2026-12-01");
    });

    it("should reject a date that is not a calendar day", async function () {
        // when / then
        expect(() => UpdateExpenseCommand.toCommand(params, {...body, date: "01/12/2026"})).to.throw(UpdateExpenseCommandError);
    });
});
