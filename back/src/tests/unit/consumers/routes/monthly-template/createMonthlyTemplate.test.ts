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

describe("Integration | Consumers | Routes | POST /monthly-templates", function () {
  let server: http.Server;

  afterEach(async function () {
    server.close();
  });

  describe("When user is authenticated", function () {
    it("should return the created template", async function () {
      // given
      const depsStub = { ...deps };
      const createdTemplate = "createdTemplate";
      depsStub.createMonthlyTemplateUsecase.execute = sinon
        .stub()
        .resolves(createdTemplate);

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .post("/monthly-templates")
        .set("Cookie", cookie);

      // then
      expect(depsStub.createMonthlyTemplateUsecase.execute).to.have.been
        .calledOnce;
      expect(response.statusCode).to.be.equal(201);
      expect(response.body.success).to.be.true;
      expect(response.body.data).to.be.equal(createdTemplate);
    });
  });

  describe("When user is not authenticated", function () {
    it("should return a 401 error", async function () {
      server = mockedServer({ isAuthenticated: false }, deps);
      await request(server).post("/monthly-templates").expect(401);
    });
  });
});
