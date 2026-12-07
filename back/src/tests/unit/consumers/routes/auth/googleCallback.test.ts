import http from "node:http";
import request from "supertest";
import { Express } from "express";
import passport from "passport";
import { afterEach } from "mocha";
import buildApi from "../../../../../consumers/api/server.js";
import deps from "../../../../../ioc/index.js";
import env from "../../../../../env-vars.js";
import { EMAIL_NOT_ALLOWED } from "../../../../../providers/auth/passport-provider.js";
import { expect } from "../../../../integration/consumers/test-helpers.js";

/** Remplace la stratégie Google : échoue comme le verify, avec ou sans motif. */
class RefusingGoogleStrategy extends passport.Strategy {
  name = "google";

  constructor(private readonly info?: { message: string }) {
    super();
  }

  authenticate(): void {
    this.fail(this.info as unknown as string);
  }
}

const serverWithGoogleRefusing = (info?: { message: string }) => {
  const setupPassport = (api: Express) => {
    api.use(passport.initialize());
    api.use(passport.session());
    passport.use(new RefusingGoogleStrategy(info));
  };
  return buildApi(env, setupPassport, deps);
};

describe("Unit | Consumers | Routes | GET /auth/google/callback", function () {
  let server: http.Server;

  afterEach(function () {
    server.close();
  });

  describe("auth-02 : email non autorisé au callback Google", function () {
    it("should answer 403 without opening a session", async function () {
      // given
      server = serverWithGoogleRefusing({ message: EMAIL_NOT_ALLOWED });

      // when
      const response = await request(server).get("/auth/google/callback?code=x");

      // then
      expect(response.statusCode).to.be.equal(403);
      expect(response.body.success).to.be.false;
      const me = await request(server)
        .get("/me")
        .set("Cookie", (response.headers["set-cookie"] as unknown as string[] | undefined) ?? []);
      expect(me.statusCode).to.be.equal(401);
    });
  });

  it("should keep redirecting when Google refuses for another reason", async function () {
    // given
    server = serverWithGoogleRefusing();

    // when
    const response = await request(server).get("/auth/google/callback?error=access_denied");

    // then
    expect(response.statusCode).to.be.equal(302);
  });
});
