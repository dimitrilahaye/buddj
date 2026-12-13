import http from "node:http";
import request from "supertest";
import { afterEach } from "mocha";
import deps from "../../../../../ioc/index.js";
import {
  authenticate,
  expect,
  mockedServer,
} from "../../../../integration/consumers/test-helpers.js";

const ONE_YEAR_MS = 1000 * 60 * 60 * 24 * 365;

type SetCookie = string | string[] | undefined;
const asList = (setCookie: SetCookie) =>
  setCookie === undefined ? undefined : ([] as string[]).concat(setCookie);

const sessionCookie = (setCookie: SetCookie) =>
  asList(setCookie)?.find((cookie) => cookie.startsWith("mkapi="));

const expiryOf = (cookie: string | undefined) => {
  const expires = cookie?.match(/expires=([^;]+)/i)?.[1];
  return expires ? new Date(expires).getTime() : undefined;
};

const visit = async (server: http.Server, cookie: SetCookie) => {
  const response = await request(server).get("/me").set("Cookie", asList(cookie) ?? []);
  return asList(response.headers["set-cookie"]);
};

/** Serveur dont la date du jour est pilotée par le test ; l'expiration du cookie reste calculée par cookie-session. */
const serverOn = (day: { now: Date }) =>
  mockedServer({ isAuthenticated: true }, { ...deps, dateProvider: { getNow: () => day.now } });

describe("Unit | Consumers | Routes | session glissante", function () {
  let server: http.Server;

  afterEach(function () {
    server.close();
  });

  describe("ses-02 : le cookie expire un an après la dernière visite", function () {
    it("should give the session cookie a one-year lifetime at sign-in", async function () {
      // given
      server = serverOn({ now: new Date("2026-03-10T09:00:00Z") });

      // when
      const cookie = await authenticate(server);

      // then
      expect(expiryOf(sessionCookie(cookie))).to.be.closeTo(Date.now() + ONE_YEAR_MS, 5000);
    });
  });

  describe("ses-01 : renouvellement au plus une fois par jour", function () {
    it("should renew the cookie for a year on the first visit of a new day", async function () {
      // given
      const day = { now: new Date("2026-03-10T09:00:00Z") };
      server = serverOn(day);
      const cookie = await authenticate(server);
      day.now = new Date("2026-03-11T08:00:00Z");

      // when
      const renewed = sessionCookie(await visit(server, cookie));

      // then
      expect(expiryOf(renewed)).to.be.closeTo(Date.now() + ONE_YEAR_MS, 5000);
    });

    it("should not send the cookie again on a second visit the same day", async function () {
      // given
      server = serverOn({ now: new Date("2026-03-10T09:00:00Z") });
      const signInCookie = await authenticate(server);
      const firstVisitCookie = (await visit(server, signInCookie)) ?? signInCookie;

      // when
      const secondVisit = await visit(server, firstVisitCookie);

      // then
      expect(sessionCookie(secondVisit)).to.be.undefined;
    });
  });
});
