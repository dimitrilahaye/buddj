import expect from "../../../test-helpers.js";
import {
  DbLoggingLevelError,
  parseDbLogging,
} from "../../../../providers/persistence/dbLogging.js";

describe("Unit | Providers | Persistence | parseDbLogging", function () {
  describe("log-01 : par défaut, pas de requêtes SQL dans les logs", function () {
    for (const raw of [undefined, "", "  "]) {
      it(`should keep only errors, warnings and migrations for ${JSON.stringify(raw)}`, function () {
        // when
        const logging = parseDbLogging(raw);

        // then
        expect(logging).to.deep.equal(["error", "warn", "migration"]);
      });
    }
  });

  describe("log-02 : niveaux choisis par DB_LOGGING", function () {
    it("should keep the listed levels, spaces ignored", function () {
      // when
      const logging = parseDbLogging(" query , error ");

      // then
      expect(logging).to.deep.equal(["query", "error"]);
    });

    it("should log everything with all", function () {
      // when
      const logging = parseDbLogging("all");

      // then
      expect(logging).to.equal("all");
    });
  });

  describe("log-03 : niveau inconnu", function () {
    it("should refuse an unknown level instead of ignoring it", function () {
      // when
      const parse = () => parseDbLogging("error,queries");

      // then
      expect(parse).to.throw(DbLoggingLevelError, "queries");
    });
  });
});
