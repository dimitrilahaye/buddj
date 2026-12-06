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

describe("Integration | Consumers | Routes | POST /monthly-templates/:id/duplicate", function () {
  let server: http.Server;

  afterEach(async function () {
    server.close();
  });

  const params = { id: "6186fae7-8e54-4de2-bb68-17b7042bd813" };
  const url = `/monthly-templates/${params.id}/duplicate`;

  describe("When user is authenticated", function () {
    it("should return the copy", async function () {
      // given
      const depsStub = { ...deps };
      const copy = "copy";
      depsStub.duplicateMonthlyTemplateUsecase.execute = sinon
        .stub()
        .resolves(copy);
      const command = Symbol("command");
      depsStub.duplicateMonthlyTemplateDeserializer = sinon
        .stub()
        .returns(command);

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server).post(url).set("Cookie", cookie);

      // then
      expect(
        depsStub.duplicateMonthlyTemplateDeserializer
      ).to.have.been.calledWith(params);
      expect(
        depsStub.duplicateMonthlyTemplateUsecase.execute
      ).to.have.been.calledWith(command);
      expect(response.statusCode).to.be.equal(201);
      expect(response.body.success).to.be.true;
      expect(response.body.data).to.be.equal(copy);
    });

    it("should return 400 error if request is malformed", async () => {
      // given
      const depsStub = { ...deps };
      depsStub.duplicateMonthlyTemplateDeserializer = sinon
        .stub()
        .throwsException(new DeserializationError("", ""));

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server).post(url).set("Cookie", cookie);

      // then
      expect(response.statusCode).to.be.equal(400);
    });

    it("should return 404 error if template is not found", async () => {
      // given
      const depsStub = { ...deps };
      depsStub.duplicateMonthlyTemplateUsecase.execute = sinon
        .stub()
        .throws(new MonthlyTemplateDoesNotExistError());
      depsStub.duplicateMonthlyTemplateDeserializer = sinon
        .stub()
        .returns(Symbol("command"));

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server).post(url).set("Cookie", cookie);

      // then
      expect(response.statusCode).to.be.equal(404);
    });
  });

  describe("When user is not authenticated", function () {
    it("should return a 401 error", async function () {
      server = mockedServer({ isAuthenticated: false }, deps);
      await request(server).post(url).expect(401);
    });
  });
});
