import http from "node:http";
import request from "supertest";
import sinon from "sinon";
import { afterEach, beforeEach } from "mocha";
import {
  authenticate,
  expect,
  mockedServer,
} from "../../../../integration/consumers/test-helpers.js";
import deps, { Deps } from "../../../../../ioc/index.js";

describe("Integration | Consumers | Routes | GET /label-suggestions", function () {
  let server: http.Server;

  function depsWith(execute: sinon.SinonStub): Deps {
    return { ...deps, suggestLabelsUsecase: { execute } as any };
  }

  describe("When user is authenticated", function () {
    afterEach(function () {
      server.close();
    });

    it("should return a 200 with the suggestions of the use-case", async function () {
      // given
      const suggestions = [{ emoji: "🛒", text: "Courses" }];
      const execute = sinon.stub().withArgs({ query: "cour" }).resolves(suggestions);
      server = mockedServer({ isAuthenticated: true }, depsWith(execute));
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .get("/label-suggestions")
        .query({ q: "cour" })
        .set("Cookie", cookie);

      // then
      expect(response.statusCode).to.equal(200);
      expect(response.body).to.deep.equal({ success: true, data: suggestions });
    });

    it("should return a 500 when the use-case fails unexpectedly", async function () {
      // given
      const execute = sinon.stub().rejects(new Error("db down"));
      server = mockedServer({ isAuthenticated: true }, depsWith(execute));
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .get("/label-suggestions")
        .query({ q: "cour" })
        .set("Cookie", cookie);

      // then
      expect(response.statusCode).to.equal(500);
      expect(response.body.success).to.be.false;
    });
  });

  describe("When user is not authenticated", function () {
    beforeEach(function () {
      server = mockedServer({ isAuthenticated: false }, depsWith(sinon.stub().resolves([])));
    });

    afterEach(function () {
      server.close();
    });

    it("should return a 401 error", async function () {
      await request(server).get("/label-suggestions").query({ q: "cour" }).expect(401);
    });
  });
});
