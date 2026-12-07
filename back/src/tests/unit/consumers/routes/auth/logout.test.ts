import http from "node:http";
import request from "supertest";
import { Express } from "express";
import passport from "passport";
import { afterEach } from "mocha";
import buildApi from "../../../../../consumers/api/server.js";
import deps from "../../../../../ioc/index.js";
import env from "../../../../../env-vars.js";
import EmailAllowlist from "../../../../../providers/auth/EmailAllowlist.js";
import UserRepository, {
  User,
} from "../../../../../providers/persistence/repositories/UserRepository.js";
import {
  buildDeserializeUser,
  serializeUser,
} from "../../../../../providers/auth/passport-provider.js";
import { expect } from "../../../../integration/consumers/test-helpers.js";

const OWNER = "owner@example.test";

/** Un seul utilisateur, gardé en mémoire avec sa version de session. */
const inMemoryUserRepository = () => {
  const owner: User = { googleId: "owner-gid", name: "Owner", email: OWNER, sessionVersion: 0 };
  return {
    get: async (googleId: string) => (googleId === owner.googleId ? { ...owner } : null),
    save: async () => {},
    incrementSessionVersion: async (googleId: string) => {
      if (googleId === owner.googleId) owner.sessionVersion = (owner.sessionVersion ?? 0) + 1;
    },
  } as unknown as UserRepository;
};

/** Connecte toujours le propriétaire, tel qu'il est en base au moment du login. */
class OwnerSignInStrategy extends passport.Strategy {
  name = "owner-sign-in";

  constructor(private readonly userRepository: UserRepository) {
    super();
  }

  authenticate(): void {
    this.userRepository.get("owner-gid").then((user) => this.success(user as Express.User));
  }
}

const serverWithOwner = () => {
  const userRepository = inMemoryUserRepository();
  // Instance dédiée : le singleton passport empile les (dé)sérialiseurs des autres tests.
  const authenticator = new passport.Passport();
  const setupPassport = (api: Express) => {
    api.use(authenticator.initialize());
    api.use(authenticator.session());
    authenticator.serializeUser(serializeUser);
    authenticator.deserializeUser(
      buildDeserializeUser({ userRepository, allowlist: EmailAllowlist.fromEnv(OWNER) })
    );
    authenticator.use(new OwnerSignInStrategy(userRepository));
    api.get("/auth/google", authenticator.authenticate("owner-sign-in"), (req, res) => {
      res.sendStatus(200);
    });
  };
  return buildApi(env, setupPassport, { ...deps, userRepository });
};

const signIn = async (server: http.Server) =>
  (await request(server).get("/auth/google")).headers["set-cookie"] as unknown as string[];

describe("Unit | Consumers | Routes | POST /auth/logout", function () {
  let server: http.Server;

  afterEach(function () {
    server.close();
  });

  describe("out-01 : la déconnexion passe par POST", function () {
    it("should no longer log out on a GET", async function () {
      // given
      server = serverWithOwner();
      const cookie = await signIn(server);

      // when
      const response = await request(server).get("/auth/logout").set("Cookie", cookie);

      // then
      expect(response.statusCode).to.be.equal(404);
      const stillSignedIn = await request(server).get("/me").set("Cookie", cookie);
      expect(stillSignedIn.statusCode).to.be.equal(200);
    });
  });

  describe("ses-03 : cookie rejoué après déconnexion", function () {
    it("should refuse a cookie replayed after logout", async function () {
      // given
      server = serverWithOwner();
      const cookie = await signIn(server);
      await request(server).post("/auth/logout").set("Cookie", cookie);

      // when
      const replay = await request(server).get("/me").set("Cookie", cookie);

      // then
      expect(replay.statusCode).to.be.equal(401);
    });
  });

  describe("ses-04 : la déconnexion vaut pour tous les appareils", function () {
    it("should end the session of the other devices too", async function () {
      // given
      server = serverWithOwner();
      const phone = await signIn(server);
      const laptop = await signIn(server);
      await request(server).post("/auth/logout").set("Cookie", phone);

      // when
      const laptopVisit = await request(server).get("/me").set("Cookie", laptop);

      // then
      expect(laptopVisit.statusCode).to.be.equal(401);
    });

    it("should let the owner sign in again after logging out", async function () {
      // given
      server = serverWithOwner();
      const oldCookie = await signIn(server);
      await request(server).post("/auth/logout").set("Cookie", oldCookie);
      const newCookie = await signIn(server);

      // when
      const visit = await request(server).get("/me").set("Cookie", newCookie);

      // then
      expect(visit.statusCode).to.be.equal(200);
    });
  });
});
