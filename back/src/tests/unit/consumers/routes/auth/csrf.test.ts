import http from "node:http";
import request from "supertest";
import sinon, { SinonStub } from "sinon";
import { afterEach, beforeEach } from "mocha";
import deps from "../../../../../ioc/index.js";
import env from "../../../../../env-vars.js";
import {
  authenticate,
  expect,
  mockedServer,
} from "../../../../integration/consumers/test-helpers.js";

const TRUSTED_ORIGIN = env.frontUrl[0].replace(/\/$/, "");
const FOREIGN_ORIGIN = "https://evil.example";

describe("Unit | Consumers | Routes | protection CSRF", function () {
  let server: http.Server;
  let cookie: string;
  let createTemplate: SinonStub;

  beforeEach(async function () {
    createTemplate = sinon.stub().resolves({ id: "template-id" });
    deps.createMonthlyTemplateUsecase.execute = createTemplate;
    server = mockedServer({ isAuthenticated: true }, deps);
    cookie = await authenticate(server);
  });

  afterEach(function () {
    server.close();
  });

  const write = () => request(server).post("/monthly-templates").set("Cookie", cookie);

  describe("csrf-01 : écriture depuis une origine étrangère", function () {
    it("should refuse the write and run nothing", async function () {
      // when
      const response = await write().set("Origin", FOREIGN_ORIGIN);

      // then
      expect(response.statusCode).to.be.equal(403);
      expect(createTemplate).not.to.have.been.called;
    });
  });

  describe("csrf-02 : écriture depuis le front", function () {
    it("should accept a write from an origin listed in FRONT_URL", async function () {
      // when
      const response = await write().set("Origin", TRUSTED_ORIGIN).send({});

      // then
      expect(response.statusCode).to.be.equal(201);
      expect(createTemplate).to.have.been.calledOnce;
    });
  });

  describe("csrf-03 : origine opaque", function () {
    it("should refuse a write whose origin is null", async function () {
      // when
      const response = await write().set("Origin", "null");

      // then
      expect(response.statusCode).to.be.equal(403);
      expect(createTemplate).not.to.have.been.called;
    });
  });

  describe("csrf-04 : client hors navigateur", function () {
    it("should accept a write without any Origin header", async function () {
      // when
      const response = await write();

      // then
      expect(response.statusCode).to.be.equal(201);
    });
  });

  describe("csrf-05 : corps non JSON", function () {
    it("should refuse a write whose body is plain text", async function () {
      // when
      const response = await write()
        .set("Origin", TRUSTED_ORIGIN)
        .set("Content-Type", "text/plain")
        .send('{"name":"pwn"}');

      // then
      expect(response.statusCode).to.be.equal(415);
      expect(createTemplate).not.to.have.been.called;
    });

    it("should refuse a write whose body is a form", async function () {
      // when
      const response = await write()
        .set("Content-Type", "application/x-www-form-urlencoded")
        .send("name=pwn");

      // then
      expect(response.statusCode).to.be.equal(415);
      expect(createTemplate).not.to.have.been.called;
    });
  });

  describe("csrf-06 : écriture sans corps", function () {
    it("should accept a write without body nor Content-Type", async function () {
      // when
      const response = await write().set("Origin", TRUSTED_ORIGIN);

      // then
      expect(response.statusCode).to.be.equal(201);
    });
  });

  describe("csrf-07 : lectures", function () {
    it("should leave reads from a foreign origin to CORS", async function () {
      // when
      const response = await request(server)
        .get("/me")
        .set("Cookie", cookie)
        .set("Origin", FOREIGN_ORIGIN);

      // then
      expect(response.statusCode).to.be.equal(200);
    });
  });
});
