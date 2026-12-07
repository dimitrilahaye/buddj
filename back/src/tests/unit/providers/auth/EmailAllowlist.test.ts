import expect from "../../../test-helpers.js";
import EmailAllowlist, {
  AllowedEmailsMissingError,
} from "../../../../providers/auth/EmailAllowlist.js";

describe("Unit | Providers | Auth | EmailAllowlist", function () {
  describe("auth-04 : comparaison insensible à la casse et aux espaces", function () {
    it("should allow an email written with another case and surrounding spaces", function () {
      // given
      const allowlist = EmailAllowlist.fromEnv(" Owner@Example.test , friend@example.test");

      // when
      const allowed = allowlist.allows("  owner@EXAMPLE.test ");

      // then
      expect(allowed).to.be.true;
    });

    it("should refuse an email that is not in the list", function () {
      // given
      const allowlist = EmailAllowlist.fromEnv("owner@example.test,friend@example.test");

      // when
      const allowed = allowlist.allows("stranger@example.test");

      // then
      expect(allowed).to.be.false;
    });

    it("should refuse a missing email", function () {
      // given
      const allowlist = EmailAllowlist.fromEnv("owner@example.test");

      // when
      const allowed = allowlist.allows(undefined);

      // then
      expect(allowed).to.be.false;
    });
  });

  describe("auth-06 : ALLOWED_EMAILS absente ou vide", function () {
    for (const raw of [undefined, "", " , , "]) {
      it(`should refuse to build the allowlist from ${JSON.stringify(raw)}`, function () {
        // when
        const build = () => EmailAllowlist.fromEnv(raw);

        // then
        expect(build).to.throw(AllowedEmailsMissingError);
      });
    }
  });
});
