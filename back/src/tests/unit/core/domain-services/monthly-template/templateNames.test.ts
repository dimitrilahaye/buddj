import expect from "../../../../test-helpers.js";
import {
  isSameTemplateName,
  nextAvailableTemplateName,
} from "../../../../../core/domain-services/monthly-template/templateNames.js";

describe("Unit | Core | Domain services | templateNames", function () {
  describe("#isSameTemplateName", () => {
    it("should ignore case and surrounding spaces", () => {
      expect(isSameTemplateName(" Été ", "été")).to.be.true;
    });

    it("should tell two different names apart", () => {
      expect(isSameTemplateName("Été", "Hiver")).to.be.false;
    });
  });

  describe("#nextAvailableTemplateName", () => {
    it("should keep the name when it is free", () => {
      expect(nextAvailableTemplateName("Nouveau template", ["Hiver"])).to.equal(
        "Nouveau template"
      );
    });

    it("should number the name after the first free index", () => {
      expect(
        nextAvailableTemplateName("Nouveau template", [
          "nouveau template",
          "Nouveau template 2",
        ])
      ).to.equal("Nouveau template 3");
    });
  });
});
