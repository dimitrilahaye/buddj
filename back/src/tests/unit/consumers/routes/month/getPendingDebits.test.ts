import * as http from "node:http";
import request from "supertest";
import {
  authenticate,
  mockedServer,
  expect,
} from "../../../../integration/consumers/test-helpers.js";
import { afterEach } from "mocha";
import deps from "../../../../../ioc/index.js";
import sinon from "sinon";

describe("Integration | Consumers | Routes | GET /pending-debits", function () {
  let server: http.Server;

  afterEach(async function () {
    server.close();
  });

  describe("When user is authenticated", function () {
    it("should return the pending debits", async function () {
      // given
      const depsStub = { ...deps };
      const pendingDebits = { outflows: [], budgets: [] };
      depsStub.getPendingDebitsUsecase.execute = sinon
        .stub()
        .resolves(pendingDebits);

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .get("/pending-debits")
        .set("Cookie", cookie);

      // then
      expect(response.statusCode).to.be.equal(200);
      expect(response.body.success).to.be.true;
      expect(response.body.data).to.deep.equal(pendingDebits);
    });
  });

  describe("When user is not authenticated", function () {
    it("should return a 401 error", async function () {
      server = mockedServer({ isAuthenticated: false }, deps);
      await request(server).get("/pending-debits").expect(401);
    });
  });
});
