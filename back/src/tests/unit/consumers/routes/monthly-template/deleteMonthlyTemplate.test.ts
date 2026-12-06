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
import DeserializationError from "../../../../../consumers/api/errors/DeserializationError.js";
import { MonthlyTemplateDoesNotExistError } from "../../../../../core/errors/MonthlyTemplateErrors.js";

describe("Integration | Consumers | Routes | DELETE /monthly-templates/:id", function () {
  let server: http.Server;

  afterEach(async function () {
    server.close();
  });

  const params = { id: "6186fae7-8e54-4de2-bb68-17b7042bd813" };

  describe("When user is authenticated", function () {
    it("should return the remaining templates", async function () {
      // given
      const depsStub = { ...deps };
      const remainingTemplates = ["remaining"];
      depsStub.deleteMonthlyTemplateUsecase.execute = sinon
        .stub()
        .resolves(remainingTemplates);
      const command = Symbol("command");
      depsStub.deleteMonthlyTemplateDeserializer = sinon
        .stub()
        .returns(command);

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .delete(`/monthly-templates/${params.id}`)
        .set("Cookie", cookie);

      // then
      expect(
        depsStub.deleteMonthlyTemplateDeserializer
      ).to.have.been.calledWith(params);
      expect(
        depsStub.deleteMonthlyTemplateUsecase.execute
      ).to.have.been.calledWith(command);
      expect(response.statusCode).to.be.equal(200);
      expect(response.body.success).to.be.true;
      expect(response.body.data).to.deep.equal(remainingTemplates);
    });

    it("should return 400 error if request is malformed", async () => {
      // given
      const depsStub = { ...deps };
      depsStub.deleteMonthlyTemplateDeserializer = sinon
        .stub()
        .throwsException(new DeserializationError("", ""));

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .delete(`/monthly-templates/${params.id}`)
        .set("Cookie", cookie);

      // then
      expect(response.statusCode).to.be.equal(400);
      expect(response.body.success).to.be.false;
    });

    it("should return 404 error if template is not found", async () => {
      // given
      const depsStub = { ...deps };
      depsStub.deleteMonthlyTemplateUsecase.execute = sinon
        .stub()
        .throws(new MonthlyTemplateDoesNotExistError());
      depsStub.deleteMonthlyTemplateDeserializer = sinon
        .stub()
        .returns(Symbol("command"));

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .delete(`/monthly-templates/${params.id}`)
        .set("Cookie", cookie);

      // then
      expect(response.statusCode).to.be.equal(404);
      expect(response.body.success).to.be.false;
    });
  });

  describe("When user is not authenticated", function () {
    it("should return a 401 error", async function () {
      server = mockedServer({ isAuthenticated: false }, deps);
      await request(server).delete(`/monthly-templates/${params.id}`).expect(401);
    });
  });
});
