import { beforeEach, expect, it } from "vitest";
import {
  forgetDeviceAccount,
  readDeviceData,
  readLastOfflineAccount,
  rememberDeviceData,
  rememberVerifiedAccount,
} from "./device-cache";
import { createSeedData } from "./roleta";
beforeEach(() => localStorage.clear());
it("never reads another account's device snapshot", () => {
  rememberDeviceData("a", createSeedData(), 3);
  expect(readDeviceData("a")?.revision).toBe(3);
  expect(readDeviceData("b")).toBeNull();
});
it("explicit sign-out removes the offline identity and snapshot", () => {
  rememberVerifiedAccount({ userId: "a", email: "a@example.test", allowed: true });
  rememberDeviceData("a", createSeedData(), 3);
  expect(readLastOfflineAccount()?.userId).toBe("a");
  forgetDeviceAccount("a");
  expect(readLastOfflineAccount()).toBeNull();
  expect(readDeviceData("a")).toBeNull();
});
