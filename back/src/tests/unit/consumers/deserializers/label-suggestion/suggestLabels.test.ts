import http from "node:http";
import request from "supertest";
import sinon from "sinon";
import { afterEach } from "mocha";
import {
  authenticate,
  expect,
  mockedServer,
} from "../../../../integration/consumers/test-helpers.js";
import deps, { Deps } from "../../../../../ioc/index.js";

describe("Unit | Consumers | Deserializers | suggestLabels (via GET /label-suggestions)", function () {
  let server: http.Server;
  let execute: sinon.SinonStub;

  async function get(query: Record<string, string | string[]>) {
    execute = sinon.stub().resolves([]);
    const depsStub: Deps = { ...deps, suggestLabelsUsecase: { execute } as any };
    server = mockedServer({ isAuthenticated: true }, depsStub);
    const cookie = await authenticate(server);
    return request(server).get("/label-suggestions").query(query).set("Cookie", cookie);
  }

  afterEach(function () {
    server.close();
  });

  it("should pass the typed text to the use-case as a command", async function () {
    // when
    const response = await get({ q: "Cour" });

    // then
    expect(response.statusCode).to.equal(200);
    expect(execute).to.have.been.calledOnceWithExactly({ query: "Cour" });
  });

  it("should refuse a missing text", async function () {
    // when
    const response = await get({});

    // then
    expect(response.statusCode).to.equal(400);
    expect(execute).not.to.have.been.called;
  });

  it("should refuse a text repeated in the query", async function () {
    // when
    const response = await get({ q: ["cour", "loy"] });

    // then
    expect(response.statusCode).to.equal(400);
    expect(execute).not.to.have.been.called;
  });

  it("should refuse a text longer than 100 characters", async function () {
    // when
    const response = await get({ q: "a".repeat(101) });

    // then
    expect(response.statusCode).to.equal(400);
    expect(execute).not.to.have.been.called;
  });
});
