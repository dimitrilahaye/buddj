import expect from "../../../../test-helpers.js";
import deserializer from "../../../../../consumers/api/deserializers/month/correctCurrentBalance.js";
import SerializationError from "../../../../../consumers/api/errors/DeserializationError.js";

describe("Unit | Consumers | deserializers | correctCurrentBalance", function () {
  const params = { monthId: "ebf6aae9-5664-4e40-974f-9b373524d031" };

  it("balance-correct-03 should return a right command", function () {
    expect(deserializer(params, { currentBalance: 1500.5 })).to.deep.equal({
      monthId: params.monthId,
      currentBalance: 1500.5,
    });
  });

  it("balance-correct-04 should accept a negative balance", function () {
    expect(deserializer(params, { currentBalance: -20 }).currentBalance).to.equal(-20);
  });

  it("balance-correct-05 should refuse a balance that is not a number", function () {
    expect(() => deserializer(params, { currentBalance: "1500" })).to.throw(
      SerializationError
    );
  });
});
