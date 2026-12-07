import http from "node:http";
import request from "supertest";
import { afterEach } from "mocha";
import deps from "../../../../../ioc/index.js";
import { expect, mockedServer } from "../../../../integration/consumers/test-helpers.js";

const AUTH_REQUESTS_ALLOWED = 20;

describe("Unit | Consumers | Routes | durcissement HTTP", function () {
  let server: http.Server;

  afterEach(function () {
    server.close();
  });

  describe("hel-01 : en-têtes de sécurité", function () {
    it("should send the security headers and hide Express", async function () {
      // given
      server = mockedServer({ isAuthenticated: false }, deps);

      // when
      const response = await request(server).get("/health");

      // then
      expect(response.headers["x-content-type-options"]).to.be.equal("nosniff");
      expect(response.headers["strict-transport-security"]).to.match(/max-age=\d+/);
      expect(response.headers["x-powered-by"]).to.be.undefined;
    });
  });

  describe("rl-01 : limite de requêtes sur /auth", function () {
    it("should answer 429 once an IP has used up its sign-in attempts", async function () {
      // given
      server = mockedServer({ isAuthenticated: false }, deps);
      for (let attempt = 0; attempt < AUTH_REQUESTS_ALLOWED; attempt++) {
        await request(server).get("/auth/google");
      }

      // when
      const response = await request(server).get("/auth/google");

      // then
      expect(response.statusCode).to.be.equal(429);
    });
  });

  describe("rl-02 : les autres routes ne sont pas limitées", function () {
    it("should still answer the health check after the sign-in limit is reached", async function () {
      // given
      server = mockedServer({ isAuthenticated: false }, deps);
      for (let attempt = 0; attempt <= AUTH_REQUESTS_ALLOWED; attempt++) {
        await request(server).get("/auth/google");
      }

      // when
      const response = await request(server).get("/health");

      // then
      expect(response.statusCode).to.be.equal(200);
    });
  });
});
