import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ signIn: vi.fn(), invalidate: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}));
vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({ invalidate: mocks.invalidate }),
  useNavigate: () => vi.fn(),
}));
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: { signInWithOAuth: mocks.signIn } } }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      getUser: async () => ({ data: { user: null }, error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
  },
}));
vi.mock("@/lib/cloud-data", () => ({ clearCloudImages: vi.fn() }));
import { AccountGate } from "@/lib/account";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("blocks repeat sign-in taps until the existing request finishes", async () => {
  let finish: ((value: { error: null }) => void) | undefined;
  mocks.signIn.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  render(
    <AccountGate>
      <span>App</span>
    </AccountGate>,
  );
  const button = await screen.findByRole("button", { name: "Entrar com Google" });
  fireEvent.click(button);
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(mocks.signIn).toHaveBeenCalledTimes(1);
  expect(mocks.signIn).toHaveBeenCalledWith("google", {
    redirect_uri: `${window.location.origin}/auth`,
  });
  await act(async () => {
    finish?.({ error: null });
  });
  expect(button).toBeEnabled();
});
