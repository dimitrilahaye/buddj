import expect, { Clock } from "../../../../../test-helpers.js";
import AccountOutflow from "../../../../../../core/models/month/account/AccountOutflow.js";

describe("Unit | Core | Models | Month | Account | AccountOutflow", function () {
  describe("#constructor", function () {
    it("should give an account outflow with right data", function () {
      // given
      const props = {
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
        isChecked: true,
      };

      // when
      const outflow = new AccountOutflow(props);

      // then
      expect(outflow).to.deep.equal({ ...props, checkedAt: null, pendingFrom: null, isYearly: false });
    });
    it("should give an account outflow with data with default isChecked false", function () {
      // given
      const props = {
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
      };

      // when
      const outflow = new AccountOutflow(props);

      // then
      expect(outflow).to.deep.equal({
        ...props,
        isChecked: false,
        checkedAt: null,
        pendingFrom: null,
        isYearly: false,
      });
    });
  });

  describe("#check", function () {
    const clock = new Clock();
    const now = new Date("2026-12-13T10:00:00.000Z");

    beforeEach(() => clock.start(now));
    afterEach(() => clock.restore());

    it("checked-order-01 should record the check date when checking an unchecked outflow", function () {
      // given
      const outflow = new AccountOutflow({
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
      });

      // when
      outflow.check();

      // then
      expect(outflow.checkedAt?.getTime()).to.equal(now.getTime());
    });

    it("checked-order-01 should keep the first check date when checking an already checked outflow", function () {
      // given
      const firstCheck = new Date("2026-12-01T08:00:00.000Z");
      const outflow = new AccountOutflow({
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
        isChecked: true,
        checkedAt: firstCheck,
      });

      // when
      outflow.check();

      // then
      expect(outflow.checkedAt).to.deep.equal(firstCheck);
    });

    it("should check the outflow", function () {
      // given
      const outflow = new AccountOutflow({
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
        isChecked: false,
      });

      // when
      outflow.check();

      // then
      expect(outflow.isChecked).to.be.true;
    });
  });

  describe("#uncheck", function () {
    it("should uncheck the outflow", function () {
      // given
      const outflow = new AccountOutflow({
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
        isChecked: true,
      });

      // when
      outflow.uncheck();

      // then
      expect(outflow.isChecked).to.be.false;
    });

    it("checked-order-01 should forget the check date when unchecking", function () {
      // given
      const outflow = new AccountOutflow({
        id: "uuid",
        label: "outlfow",
        amount: 10.05,
        isChecked: true,
        checkedAt: new Date("2026-12-01T08:00:00.000Z"),
      });

      // when
      outflow.uncheck();

      // then
      expect(outflow.checkedAt).to.be.null;
    });
  });
});
