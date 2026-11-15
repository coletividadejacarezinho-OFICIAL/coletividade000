import { describe, expect, it, vi } from "vitest";
import { createUpdateController, formatAppVersion } from "./app-update";

function workerFixture() {
  const worker = Object.assign(new EventTarget(), {
    state: "installed",
    postMessage: vi.fn(),
  });
  const registration = Object.assign(new EventTarget(), {
    waiting: worker as typeof worker | null,
    installing: null as typeof worker | null,
    update: vi.fn().mockResolvedValue(undefined),
  });
  return { worker, registration, reg: registration as unknown as ServiceWorkerRegistration };
}

describe("installed-app updates", () => {
  it("does not activate a release during a wheel spin", async () => {
    const { reg, worker } = workerFixture();
    const controller = createUpdateController(vi.fn());
    controller.setBusy(true);
    await controller.attach(reg, true);
    await controller.apply();
    expect(worker.postMessage).not.toHaveBeenCalled();
    expect(controller.getSnapshot().available).toBe(true);
  });
  it("does not activate during recording and enables the notice after stopping", async () => {
    const { reg, worker } = workerFixture();
    const controller = createUpdateController(vi.fn());
    await controller.attach(reg, false);
    controller.setBusy(true);
    await controller.apply();
    expect(worker.postMessage).not.toHaveBeenCalled();
    controller.setBusy(false);
    await controller.apply();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });
  it("reloads only after the user accepts and the new worker activates", async () => {
    const { reg, worker } = workerFixture();
    const reload = vi.fn();
    const controller = createUpdateController(reload);
    await controller.attach(reg, false);
    expect(reload).not.toHaveBeenCalled();
    expect(worker.postMessage).not.toHaveBeenCalled();
    await controller.apply();
    expect(reload).not.toHaveBeenCalled();
    worker.state = "activated";
    worker.dispatchEvent(new Event("statechange"));
    expect(reload).toHaveBeenCalledOnce();
  });
  it("applies a previously waiting release on the next launch without another tap", async () => {
    const { reg, worker } = workerFixture();
    const controller = createUpdateController(vi.fn());
    await controller.attach(reg, true);
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });
  it("checks with the browser update API and reports current when nothing is waiting", async () => {
    const { reg, registration } = workerFixture();
    registration.waiting = null;
    const controller = createUpdateController(vi.fn());
    await controller.attach(reg, false);
    await controller.check(true);
    expect(registration.update).toHaveBeenCalledOnce();
    expect(controller.getSnapshot().status).toBe("current");
  });
  it("waits for installation before reporting a new release", async () => {
    const { reg, registration, worker } = workerFixture();
    registration.waiting = null;
    worker.state = "installing";
    registration.installing = worker;
    const controller = createUpdateController(vi.fn());
    await controller.attach(reg, false);
    const checking = controller.check(true);
    await Promise.resolve();
    expect(controller.getSnapshot().status).toBe("checking");
    registration.waiting = worker;
    worker.state = "installed";
    worker.dispatchEvent(new Event("statechange"));
    await checking;
    expect(controller.getSnapshot().status).toBe("available");
  });
  it("keeps the pending release when offline without attempting the network", async () => {
    const { reg, registration } = workerFixture();
    const controller = createUpdateController(vi.fn());
    await controller.attach(reg, false);
    await controller.check(false);
    expect(registration.update).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({ available: true, status: "offline" });
  });
  it("formats the version date in São Paulo time", () => {
    expect(formatAppVersion("2026-11-15T18:50:00.000Z")).toBe("15/11/2026 15:50");
  });
});
