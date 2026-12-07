import http from "node:http";
import request from "supertest";
import { afterEach } from "mocha";
import deps from "../../../../../ioc/index.js";
import { expect, mockedServer } from "../../../../integration/consumers/test-helpers.js";

describe("Unit | Consumers | Routes | routes publiques", function () {
  let server: http.Server;

  afterEach(function () {
    server.close();
  });

  describe("pub-01 : un chemin qui contient « health » n'est pas public", function () {
    it("should refuse a protected route whose parameter is health", async function () {
      // given
      server = mockedServer({ isAuthenticated: false }, deps);

      // when
      const response = await request(server).get("/projects/category/health");

      // then
      expect(response.statusCode).to.be.equal(401);
    });
  });

  describe("pub-02 : un chemin qui contient « auth/google » n'est pas public", function () {
    it("should refuse a path that only contains auth/google", async function () {
      // given
      server = mockedServer({ isAuthenticated: false }, deps);

      // when
      const response = await request(server).get("/months/auth/google");

      // then
      expect(response.statusCode).to.be.equal(401);
    });
  });

  describe("pub-03 : les vraies routes publiques le restent", function () {
    it("should answer the health check without a session", async function () {
      // given
      server = mockedServer({ isAuthenticated: false }, deps);

      // when
      const response = await request(server).get("/health");

      // then
      expect(response.statusCode).to.be.equal(200);
      expect(response.body.message).to.be.equal("Ok");
    });
  });
});
