import sinon from "sinon";
import expect from "../../test-helpers.js";
import errorHandler from "../../../consumers/api/errorHandler.js";
import { AccountInitialBalanceError } from "../../../core/errors/AccountErrors.js";
import { MonthlyTemplateNameAlreadyUsedError } from "../../../core/errors/MonthlyTemplateErrors.js";

function fakeResponse() {
  const response = {
    status: sinon.stub(),
    json: sinon.stub(),
  };
  response.status.returns(response);
  return response;
}

describe("Unit | Consumers | errorHandler", function () {
  let consoleError: sinon.SinonStub;

  beforeEach(() => {
    consoleError = sinon.stub(console, "error");
  });

  afterEach(() => {
    consoleError.restore();
  });

  it("should not send the message of an unexpected error to the client", function () {
    // given
    const response = fakeResponse();
    const error = new Error('column "is_yearly" does not exist');

    // when
    errorHandler(error, {} as any, response as any, () => {});

    // then
    expect(response.status).to.have.been.calledWith(500);
    expect(response.json).to.have.been.calledWith({
      success: false,
      message: "Une erreur inattendue est survenue, veuillez réessayer",
    });
  });

  it("should log the unexpected error with its details", function () {
    // given
    const response = fakeResponse();
    const error = new Error('column "is_yearly" does not exist');

    // when
    errorHandler(error, {} as any, response as any, () => {});

    // then
    expect(consoleError).to.have.been.calledWith(500, error);
  });

  it("should send the message of a business error to the client", function () {
    // given
    const response = fakeResponse();

    // when
    errorHandler(new AccountInitialBalanceError(), {} as any, response as any, () => {});

    // then
    expect(response.status).to.have.been.calledWith(422);
    expect(response.json).to.have.been.calledWith({
      success: false,
      message: "Le solde initial doit être positif",
    });
  });

  it("should answer 422 when a template name is already used", function () {
    // given
    const response = fakeResponse();

    // when
    errorHandler(
      new MonthlyTemplateNameAlreadyUsedError(),
      {} as any,
      response as any,
      () => {}
    );

    // then
    expect(response.status).to.have.been.calledWith(422);
    expect(response.json).to.have.been.calledWith({
      success: false,
      message: "Un template porte déjà ce nom",
    });
  });

  it("json-01 should answer 400 to a malformed JSON body", function () {
    // given : erreur levée par express.json() sur un corps illisible
    const response = fakeResponse();
    const error = Object.assign(
      new SyntaxError("Unexpected token } in JSON at position 12"),
      { type: "entity.parse.failed", status: 400 }
    );

    // when
    errorHandler(error, {} as any, response as any, () => {});

    // then
    expect(response.status).to.have.been.calledWith(400);
    expect(response.json).to.have.been.calledWith({
      success: false,
      message: "Le corps de la requête n'est pas un JSON valide",
    });
  });
});
