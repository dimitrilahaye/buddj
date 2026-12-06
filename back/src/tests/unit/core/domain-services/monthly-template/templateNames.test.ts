import expect from "../../../../test-helpers.js";
import { isSameTemplateName } from "../../../../../core/domain-services/monthly-template/templateNames.js";

describe("Unit | Core | Domain services | templateNames", function () {
  describe("#isSameTemplateName", () => {
    it("should ignore case and surrounding spaces", () => {
      expect(isSameTemplateName(" Été ", "été")).to.be.true;
    });

    it("should tell two different names apart", () => {
      expect(isSameTemplateName("Été", "Hiver")).to.be.false;
    });
  });
});
