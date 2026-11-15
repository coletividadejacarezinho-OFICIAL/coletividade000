import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { rememberVerifiedAccount } from "@/lib/device-cache";
const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  user: vi.fn(),
  enter: vi.fn(),
  logout: vi.fn(),
  listener: undefined as undefined | ((event: string) => void),
}));
vi.mock("@tanstack/react-query", () => {
  const client = { invalidateQueries: vi.fn(), cancelQueries: vi.fn(), clear: vi.fn() };
  return { useQueryClient: () => client };
});
vi.mock("@tanstack/react-router", () => {
  const router = { invalidate: vi.fn() };
  return { useRouter: () => router, useNavigate: () => vi.fn() };
});
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: { signInWithOAuth: vi.fn() } } }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: mocks.enter,
    auth: {
      getSession: mocks.session,
      getUser: mocks.user,
      signOut: mocks.logout,
      onAuthStateChange: (fn: (event: string) => void) => {
        mocks.listener = fn;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    },
  },
}));
vi.mock("@/lib/cloud-data", () => ({ clearCloudImages: vi.fn() }));
import { AccountGate, useAccount } from "@/lib/account";
let mounts = 0;
function Probe() {
  const account = useAccount();
  return (
    <div
      ref={(el) => {
        if (el) mounts++;
      }}
    >
      Loaded {account.userId}
      <span>{account.verified ? "confirmed" : "read-only"}</span>
    </div>
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mounts = 0;
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  mocks.session.mockResolvedValue({ data: { session: { user: { id: "a" } } } });
  mocks.user.mockResolvedValue({ data: { user: { id: "a" } }, error: null });
  mocks.enter.mockResolvedValue({
    data: { userId: "a", email: "a@example.test", allowed: true },
    error: null,
  });
});
afterEach(cleanup);
it("does not verify access when no session exists", async () => {
  mocks.session.mockResolvedValue({ data: { session: null } });
  render(<AccountGate><Probe /></AccountGate>);
  await screen.findByRole("button", { name: "Entrar com Google" });
  expect(mocks.user).not.toHaveBeenCalled();
  expect(mocks.enter).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
});
it("shows the entry connection warning only offline", async () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  render(<AccountGate><Probe /></AccountGate>);
  await screen.findByRole("alert");
  expect(screen.getByRole("button", { name: "Entrar com Google" })).toBeDisabled();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
  mocks.session.mockResolvedValue({ data: { session: null } });
  await act(async () => window.dispatchEvent(new Event("online")));
  expect(screen.queryByRole("alert")).toBeNull();
});
it("keeps the mounted app through access-check network errors and retries", async () => {
  render(
    <AccountGate>
      <Probe />
    </AccountGate>,
  );
  await screen.findByText("confirmed");
  const node = screen.getByText(/Loaded a/);
  mocks.user.mockRejectedValueOnce(new Error("Network"));
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  await screen.findByText("read-only");
  expect(screen.getByText(/Loaded a/)).toBe(node);
  expect(screen.queryByRole("button", { name: "Entrar com Google" })).toBeNull();
  await act(async () => {
    window.dispatchEvent(new Event("online"));
  });
  await waitFor(() => expect(screen.getByText("confirmed")).toBeTruthy());
  expect(screen.getByText(/Loaded a/)).toBe(node);
});
it("opens the last verified account offline without contacting Cloud", async () => {
  rememberVerifiedAccount({ userId: "a", email: "a@example.test", allowed: true });
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  render(
    <AccountGate>
      <Probe />
    </AccountGate>,
  );
  await screen.findByText("read-only");
  expect(mocks.enter).not.toHaveBeenCalled();
  expect(mocks.user).not.toHaveBeenCalled();
});
