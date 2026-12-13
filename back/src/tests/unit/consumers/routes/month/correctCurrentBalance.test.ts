import http from "node:http";
import request from "supertest";
import sinon, { SinonStub } from "sinon";
import { afterEach, beforeEach } from "mocha";
import {
  authenticate,
  expect,
  mockedServer,
} from "../../../../integration/consumers/test-helpers.js";
import deps, { Deps } from "../../../../../ioc/index.js";
import { CorrectCurrentBalanceCommand } from "../../../../../core/usecases/month/CorrectCurrentBalance.js";
import { MonthNotFoundError } from "../../../../../core/errors/MonthErrors.js";

describe("Integration | Consumers | Routes | PUT /months/:monthId/current-balance", function () {
  let server: http.Server;
  const monthId = "a0c3861c-1383-4ef3-8c6b-167dcddd8f78";

  describe("When user is authenticated", function () {
    afterEach(async function () {
      server.close();
    });

    it("balance-correct-06 should return a 200 with the updated month", async function () {
      // given
      const command: CorrectCurrentBalanceCommand = { monthId, currentBalance: 1500 };
      const updatedMonth = Symbol("updatedMonth");
      const dto = "dto";
      const depsStub: Deps = {
        ...deps,
        monthDto: sinon.stub().withArgs(updatedMonth).returns(dto),
        correctCurrentBalanceDeserializer: sinon
          .stub()
          .withArgs({ monthId }, { currentBalance: 1500 })
          .returns(command),
      };
      depsStub.correctCurrentBalanceUsecase.execute = sinon
        .stub()
        .withArgs(command)
        .resolves(updatedMonth);

      server = mockedServer({ isAuthenticated: true }, depsStub);
      const cookie = await authenticate(server);

      // when
      const response = await request(server)
        .put(`/months/${monthId}/current-balance`)
        .send({ currentBalance: 1500 })
        .set("Cookie", cookie);

      // then
      expect(
        (depsStub.correctCurrentBalanceDeserializer as SinonStub).args
      ).to.deep.equal([[{ monthId }, { currentBalance: 1500 }]]);
      expect(
        (depsStub.correctCurrentBalanceUsecase.execute as SinonStub).args
      ).to.deep.equal([[command]]);
      expect(response.statusCode).to.be.equal(200);
      expect(response.body.success).to.be.true;
      expect(response.body.data).to.be.equal(dto);
    });

    it("balance-correct-07 should return a 400 if the body is malformed", async function () {
      server = mockedServer({ isAuthenticated: true }, deps);
      const cookie = await authenticate(server);

      const response = await request(server)
        .put(`/months/${monthId}/current-balance`)
        .send({ currentBalance: "1500" })
        .set("Cookie", cookie);

      expect(response.statusCode).to.be.equal(400);
      expect(response.body.success).to.be.false;
      expect(response.body.message).to.match(/^correctCurrentBalance:/);
    });

    it("balance-correct-08 should return a 404 if the month is not found", async function () {
      deps.correctCurrentBalanceUsecase.execute = sinon
        .stub()
        .throwsException(new MonthNotFoundError());
      server = mockedServer({ isAuthenticated: true }, deps);
      const cookie = await authenticate(server);

      const response = await request(server)
        .put(`/months/${monthId}/current-balance`)
        .send({ currentBalance: 1500 })
        .set("Cookie", cookie);

      expect(response.statusCode).to.be.equal(404);
      expect(response.body.success).to.be.false;
    });
  });

  describe("When user is not authenticated", function () {
    beforeEach(async function () {
      server = mockedServer({ isAuthenticated: false }, deps);
    });

    afterEach(function () {
      server.close();
    });

    it("balance-correct-09 should return a 401 error", async function () {
      await request(server).put(`/months/${monthId}/current-balance`).expect(401);
    });
  });
});
