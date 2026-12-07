import pg from "pg";
import { after, afterEach, before } from "mocha";
import expect from "../../../../test-helpers.js";
import env from "../../../../../env-vars.js";
import UserRepository from "../../../../../providers/persistence/repositories/UserRepository.js";
import { clearDB } from "../../test-helpers.js";

describe("Integration | Providers | Persistence | Repositories | UserRepository", function () {
  const client = new pg.Client({
    user: env.dbUser,
    database: env.dbName,
    port: env.dbPort,
    host: env.dbUrl,
    password: env.dbPassword,
  });
  const repository = new UserRepository(client);

  before(async function () {
    await client.connect();
  });

  after(async function () {
    await client.end();
  });

  afterEach(async function () {
    await clearDB();
  });

  it("should save a new user and read it back", async function () {
    // given
    const user = { googleId: "owner-gid", name: "Owner", email: "owner@example.test" };

    // when
    await repository.save({ user });

    // then
    const saved = await repository.get("owner-gid");
    expect(saved).to.include(user);
  });

  describe("ses-04 : version de session", function () {
    it("should start a new user at session version 0", async function () {
      // given
      await repository.save({ user: { googleId: "owner-gid", name: "Owner", email: "owner@example.test" } });

      // when
      const user = await repository.get("owner-gid");

      // then
      expect(user?.sessionVersion).to.be.equal(0);
    });

    it("should increment the session version", async function () {
      // given
      await repository.save({ user: { googleId: "owner-gid", name: "Owner", email: "owner@example.test" } });

      // when
      await repository.incrementSessionVersion("owner-gid");

      // then
      const user = await repository.get("owner-gid");
      expect(user?.sessionVersion).to.be.equal(1);
    });
  });

  describe("tok-03 : aucun token Google en base", function () {
    it("should have no column left to store Google tokens", async function () {
      // when
      const { rows } = await client.query(
        "SELECT column_name FROM information_schema.columns WHERE table_name = 'users'"
      );

      // then
      expect(rows.map((row) => row.column_name)).not.to.include("tokens");
    });
  });
});
