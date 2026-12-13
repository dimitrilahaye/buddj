import sinon from "sinon";
import expect from "../../../test-helpers.js";
import AccountOutflow from "../../../../core/models/month/account/AccountOutflow.js";
import AccountOutflowFactory from "../../../../core/factories/AccountOutflowFactory.js";
import {
  AccountOutflowAmountMustBePositiveError,
  AccountOutflowLabelCanNotBeEmptyError,
} from "../../../../core/errors/AccountOuflowErrors.js";

describe("Unit | Core | Factories | AccountOutflowFactory", function () {
  describe("#create", function () {
    it("should give an outflow with right data", function () {
      // given
      const idProvider = {
        get: sinon.stub<any, string>(),
      };
      idProvider.get.returns("uuid");

      const factory = new AccountOutflowFactory(idProvider);
      const command = {
        label: "Tandem",
        amount: 10,
      };

      // when
      const expense = factory.create(command);

      // then
      expect(expense).to.be.instanceof(AccountOutflow);
      expect(expense).to.deep.equal({
        id: "uuid",
        label: "Tandem",
        amount: 10,
        isChecked: false,
        checkedAt: null,
        pendingFrom: null,
        isYearly: false,
      });
    });

    for (const label of ["", "   "]) {
      it(`add-01 should refuse the label ${JSON.stringify(label)}`, function () {
        // given
        const factory = new AccountOutflowFactory({ get: () => "uuid" });

        // when / then
        expect(() => factory.create({ label, amount: 10 })).to.throw(
          AccountOutflowLabelCanNotBeEmptyError
        );
      });
    }

    for (const amount of [0, -10]) {
      it(`add-02 should refuse the amount ${amount}`, function () {
        // given
        const factory = new AccountOutflowFactory({ get: () => "uuid" });

        // when / then
        expect(() => factory.create({ label: "Tandem", amount })).to.throw(
          AccountOutflowAmountMustBePositiveError
        );
      });
    }
  });
});
