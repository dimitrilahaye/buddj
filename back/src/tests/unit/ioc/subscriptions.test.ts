import sinon from "sinon";
import expect from "../../test-helpers.js";
import { registerSubscriptions } from "../../../ioc/subscriptions.js";
import { DomainEventName } from "../../../core/events/DomainEventMap.js";

describe("Unit | IoC | Subscriptions", function () {
  function setup() {
    const handlers = new Map<DomainEventName, (payload: any) => Promise<void>>();
    const subscriber = {
      subscribe: (name: DomainEventName, handler: any) =>
        handlers.set(name, handler),
    };
    const trackSpendingUsecase = { execute: sinon.stub().resolves() } as any;
    const untrackSpendingUsecase = { execute: sinon.stub().resolves() } as any;
    const updateTrackedSpendingUsecase = {
      execute: sinon.stub().resolves(),
    } as any;
    registerSubscriptions(subscriber, {
      trackSpendingUsecase,
      untrackSpendingUsecase,
      updateTrackedSpendingUsecase,
    });
    return {
      handlers,
      trackSpendingUsecase,
      untrackSpendingUsecase,
      updateTrackedSpendingUsecase,
    };
  }

  it("should track an added expense", async function () {
    const { handlers, trackSpendingUsecase } = setup();
    const occurredAt = new Date();

    await handlers.get("expenseAdded")!({
      expenseId: "expense-id",
      label: "Courses",
      amount: 42,
      occurredAt,
    });

    expect(trackSpendingUsecase.execute).to.have.been.calledOnceWithExactly({
      kind: "expense",
      sourceId: "expense-id",
      label: "Courses",
      amount: 42,
      occurredAt,
    });
  });

  it("should track a checked outflow", async function () {
    const { handlers, trackSpendingUsecase } = setup();
    const occurredAt = new Date();

    await handlers.get("outflowChecked")!({
      outflowId: "outflow-id",
      label: "Énergie Plus",
      amount: 86.45,
      occurredAt,
    });

    expect(trackSpendingUsecase.execute).to.have.been.calledOnceWithExactly({
      kind: "outflow",
      sourceId: "outflow-id",
      label: "Énergie Plus",
      amount: 86.45,
      occurredAt,
    });
  });

  it("should untrack a deleted expense", async function () {
    const { handlers, untrackSpendingUsecase } = setup();

    await handlers.get("expenseDeleted")!({ expenseId: "expense-id" });

    expect(untrackSpendingUsecase.execute).to.have.been.calledOnceWithExactly({
      kind: "expense",
      sourceId: "expense-id",
    });
  });

  it("should untrack an unchecked outflow", async function () {
    const { handlers, untrackSpendingUsecase } = setup();

    await handlers.get("outflowUnchecked")!({ outflowId: "outflow-id" });

    expect(untrackSpendingUsecase.execute).to.have.been.calledOnceWithExactly({
      kind: "outflow",
      sourceId: "outflow-id",
    });
  });

  it("should untrack a deleted outflow", async function () {
    const { handlers, untrackSpendingUsecase } = setup();

    await handlers.get("outflowDeleted")!({ outflowId: "outflow-id" });

    expect(untrackSpendingUsecase.execute).to.have.been.calledOnceWithExactly({
      kind: "outflow",
      sourceId: "outflow-id",
    });
  });

  it("should update the tracked spending of an updated expense", async function () {
    const { handlers, updateTrackedSpendingUsecase } = setup();

    await handlers.get("expenseUpdated")!({
      expenseId: "expense-id",
      label: "Courses bio",
      amount: 50,
    });

    expect(
      updateTrackedSpendingUsecase.execute
    ).to.have.been.calledOnceWithExactly({
      kind: "expense",
      sourceId: "expense-id",
      label: "Courses bio",
      amount: 50,
    });
  });

  it("should move the tracked spending of an expense moved to another day", async function () {
    const { handlers, updateTrackedSpendingUsecase } = setup();
    const occurredAt = new Date("2026-12-01T09:30:00.000Z");

    await handlers.get("expenseUpdated")!({
      expenseId: "expense-id",
      label: "Courses bio",
      amount: 50,
      occurredAt,
    });

    expect(
      updateTrackedSpendingUsecase.execute
    ).to.have.been.calledOnceWithExactly({
      kind: "expense",
      sourceId: "expense-id",
      label: "Courses bio",
      amount: 50,
      occurredAt,
    });
  });

  it("should update the tracked spending of an updated outflow", async function () {
    const { handlers, updateTrackedSpendingUsecase } = setup();

    await handlers.get("outflowUpdated")!({
      outflowId: "outflow-id",
      label: "Énergie Plus",
      amount: 120,
    });

    expect(
      updateTrackedSpendingUsecase.execute
    ).to.have.been.calledOnceWithExactly({
      kind: "outflow",
      sourceId: "outflow-id",
      label: "Énergie Plus",
      amount: 120,
    });
  });
});
