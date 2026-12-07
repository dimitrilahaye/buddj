import http from "node:http";
import request from "supertest";
import { afterEach } from "mocha";
import deps from "../../../../../ioc/index.js";
import { Clock } from "../../../../test-helpers.js";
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

describe("Unit | Consumers | Routes | session glissante", function () {
  let server: http.Server;
  const clock = new Clock();

  afterEach(function () {
    server.close();
    clock.restore();
  });

  describe("ses-02 : le cookie expire un an après la dernière visite", function () {
    it("should give the session cookie a one-year lifetime at sign-in", async function () {
      // given
      const now = new Date("2026-03-10T09:00:00Z");
      clock.start(now);
      server = mockedServer({ isAuthenticated: true }, deps);

      // when
      const cookie = await authenticate(server);

      // then
      expect(expiryOf(sessionCookie(cookie))).to.be.closeTo(now.getTime() + ONE_YEAR_MS, 5000);
    });
  });

  describe("ses-01 : renouvellement au plus une fois par jour", function () {
    it("should renew the cookie for a year on the first visit of a new day", async function () {
      // given
      clock.start(new Date("2026-03-10T09:00:00Z"));
      server = mockedServer({ isAuthenticated: true }, deps);
      const cookie = await authenticate(server);
      clock.restore();
      const nextDay = new Date("2026-03-11T08:00:00Z");
      clock.start(nextDay);

      // when
      const renewed = sessionCookie(await visit(server, cookie));

      // then
      expect(expiryOf(renewed)).to.be.closeTo(nextDay.getTime() + ONE_YEAR_MS, 5000);
    });

    it("should not send the cookie again on a second visit the same day", async function () {
      // given
      clock.start(new Date("2026-03-10T09:00:00Z"));
      server = mockedServer({ isAuthenticated: true }, deps);
      const signInCookie = await authenticate(server);
      const firstVisitCookie = (await visit(server, signInCookie)) ?? signInCookie;

      // when
      const secondVisit = await visit(server, firstVisitCookie);

      // then
      expect(sessionCookie(secondVisit)).to.be.undefined;
    });
  });
});
