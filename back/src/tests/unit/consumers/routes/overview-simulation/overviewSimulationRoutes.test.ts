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
import {
  OverviewSimulationNameCanNotBeEmptyError,
  OverviewSimulationNotFoundError,
} from "../../../../../core/errors/OverviewSimulationErrors.js";

const SIMULATION_ID = "7a5b8c62-4b7e-4c0e-9c3e-1f2d3e4f5a6b";

const content = {
  name: "Année avec voiture",
  salary: 2500,
  lines: [
    {
      id: "line-id",
      kind: "charge",
      origin: "template",
      label: "🏠 Loyer",
      amount: 800,
      months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      monthAmounts: [{ month: 8, amount: 850 }],
    },
  ],
  exclusions: [{ lineId: "line-id", month: 3 }],
};

describe("Integration | Consumers | Routes | /overview-simulations", function () {
  let server: http.Server;

  afterEach(function () {
    server?.close();
  });

  async function serverWith(overrides: Partial<Deps>) {
    server = mockedServer({ isAuthenticated: true }, { ...deps, ...overrides });
    return authenticate(server);
  }

  it("GET should return the dto of every simulation", async function () {
    // given
    const cookie = await serverWith({
      getOverviewSimulationsUsecase: {
        execute: sinon.stub().resolves(["a", "b"]),
      } as any,
      overviewSimulationDto: ((simulation: string) => `dto-${simulation}`) as any,
    });

    // when
    const response = await request(server)
      .get("/overview-simulations")
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(200);
    expect(response.body).to.deep.equal({
      success: true,
      data: ["dto-a", "dto-b"],
    });
  });

  it("GET by id should return the dto of the simulation", async function () {
    // given
    const execute = sinon.stub().resolves("simulation");
    const cookie = await serverWith({
      getOverviewSimulationUsecase: { execute } as any,
      overviewSimulationDto: (() => "dto") as any,
    });

    // when
    const response = await request(server)
      .get(`/overview-simulations/${SIMULATION_ID}`)
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(200);
    expect(response.body.data).to.equal("dto");
    expect(execute).to.have.been.calledOnceWith({ id: SIMULATION_ID });
  });

  it("GET by id should return 404 when the simulation does not exist", async function () {
    // given
    const cookie = await serverWith({
      getOverviewSimulationUsecase: {
        execute: sinon.stub().rejects(new OverviewSimulationNotFoundError()),
      } as any,
    });

    // when
    const response = await request(server)
      .get(`/overview-simulations/${SIMULATION_ID}`)
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(404);
  });

  it("POST should create the simulation and return 201", async function () {
    // given
    const execute = sinon.stub().resolves("simulation");
    const cookie = await serverWith({
      createOverviewSimulationUsecase: { execute } as any,
      overviewSimulationDto: (() => "dto") as any,
    });

    // when
    const response = await request(server)
      .post("/overview-simulations")
      .send({ ...content, templateName: "📅 Mois classique", extra: "ignored" })
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(201);
    expect(response.body.data).to.equal("dto");
    expect(execute).to.have.been.calledOnceWith({
      ...content,
      templateName: "📅 Mois classique",
    });
  });

  it("POST should return 400 on a month out of the year", async function () {
    // given
    const cookie = await serverWith({});

    // when
    const response = await request(server)
      .post("/overview-simulations")
      .send({
        ...content,
        templateName: null,
        exclusions: [{ lineId: "line-id", month: 12 }],
      })
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(400);
  });

  it("POST should return 422 when the name is empty", async function () {
    // given
    const cookie = await serverWith({
      createOverviewSimulationUsecase: {
        execute: sinon
          .stub()
          .rejects(new OverviewSimulationNameCanNotBeEmptyError()),
      } as any,
    });

    // when
    const response = await request(server)
      .post("/overview-simulations")
      .send({ ...content, name: "", templateName: null })
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(422);
  });

  it("PUT should replace the content of the simulation", async function () {
    // given
    const execute = sinon.stub().resolves("simulation");
    const cookie = await serverWith({
      updateOverviewSimulationUsecase: { execute } as any,
      overviewSimulationDto: (() => "dto") as any,
    });

    // when
    const response = await request(server)
      .put(`/overview-simulations/${SIMULATION_ID}`)
      .send(content)
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(200);
    expect(response.body.data).to.equal("dto");
    expect(execute).to.have.been.calledOnceWith({
      id: SIMULATION_ID,
      ...content,
    });
  });

  it("PUT should return 400 on an invalid id", async function () {
    // given
    const cookie = await serverWith({});

    // when
    const response = await request(server)
      .put("/overview-simulations/not-a-uuid")
      .send(content)
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(400);
  });

  it("DELETE should remove the simulation", async function () {
    // given
    const execute = sinon.stub().resolves();
    const cookie = await serverWith({
      removeOverviewSimulationUsecase: { execute } as any,
    });

    // when
    const response = await request(server)
      .delete(`/overview-simulations/${SIMULATION_ID}`)
      .set("Cookie", cookie);

    // then
    expect(response.statusCode).to.equal(200);
    expect(execute).to.have.been.calledOnceWith({ id: SIMULATION_ID });
  });

  it("should return 401 when the user is not authenticated", async function () {
    // given
    server = mockedServer({ isAuthenticated: false }, deps);

    // when / then
    await request(server).get("/overview-simulations").expect(401);
  });
});
