import http from "node:http";
import request from "supertest";
import { Express } from "express";
import passport from "passport";
import { afterEach } from "mocha";
import buildApi from "../../../../../consumers/api/server.js";
import deps from "../../../../../ioc/index.js";
import env from "../../../../../env-vars.js";
import passportConfig from "../../../../../providers/auth/passport-provider.js";
import EmailAllowlist from "../../../../../providers/auth/EmailAllowlist.js";
import { expect } from "../../../../integration/consumers/test-helpers.js";

const serverWithRealGoogleStrategy = () => {
  const setupPassport = (api: Express) => {
    api.use(passport.initialize());
    api.use(passport.session());
    passportConfig(
      passport,
      {
        clientID: "client-id.apps.googleusercontent.com",
        clientSecret: "client-secret",
        callbackURL: "http://localhost/auth/google/callback",
        scope: "email profile",
      },
      {
        userRepository: deps.userRepository,
        allowlist: EmailAllowlist.fromEnv("owner@example.test"),
      }
    );
  };
  return buildApi({ ...env, scopes: "email profile" }, setupPassport, deps);
};

describe("Unit | Consumers | Routes | GET /auth/google", function () {
  let server: http.Server;

  afterEach(function () {
    server.close();
  });

  describe("tok-01 : pas d'accès hors ligne ni de consentement forcé", function () {
    it("should redirect to Google without asking for offline access nor forcing consent", async function () {
      // given
      server = serverWithRealGoogleStrategy();

      // when
      const response = await request(server).get("/auth/google");

      // then
      expect(response.statusCode).to.be.equal(302);
      const googleUrl = new URL(response.headers.location);
      expect(googleUrl.hostname).to.be.equal("accounts.google.com");
      expect(googleUrl.searchParams.get("access_type")).to.be.null;
      expect(googleUrl.searchParams.get("prompt")).to.be.null;
    });
  });
});
