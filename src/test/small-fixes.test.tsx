import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createDraw, createSeedData } from "@/lib/roleta";
const mocks = vi.hoisted(() => ({
  store: vi.fn(),
  save: vi.fn(),
  navigate: vi.fn(),
  volume: vi.fn(),
  download: vi.fn(),
}));
vi.mock("@/lib/store", () => ({ useStore: mocks.store }));
vi.mock("@/lib/account", () => ({ useAccount: () => ({ userId: "conta-ficticia-ajustes" }) }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useNavigate: () => mocks.navigate,
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/lib/sound", () => ({
  setVolume: mocks.volume,
  unlockAudio: vi.fn(),
  playTick: vi.fn(),
  playFanfare: vi.fn(),
  playApplause: vi.fn(),
}));
vi.mock("@/lib/install", () => ({ useInstallState: () => ({}), useFullscreen: () => ({}) }));
vi.mock("@/components/ui/slider", () => ({
  Slider: ({
    value,
    onValueChange,
    onValueCommit,
  }: {
    value: number[];
    onValueChange: (v: number[]) => void;
    onValueCommit: (v: number[]) => void;
  }) => (
    <input
      aria-label="Volume"
      value={value[0]}
      onChange={(e) => onValueChange([Number(e.target.value)])}
      onBlur={(e) => onValueCommit([Number(e.target.value)])}
    />
  ),
}));
vi.mock("@/components/app/AccountSettings", () => ({ AccountSettings: () => null }));
vi.mock("@/components/app/AppVersionSettings", () => ({ AppVersionSettings: () => null }));
vi.mock("@/components/app/VideoLibrary", () => ({ VideoLibrary: () => null }));
vi.mock("@/components/app/DrawForm", () => ({ DrawForm: () => null }));
vi.mock("@/components/app/MerchantForm", () => ({ MerchantForm: () => null }));
vi.mock("@/components/app/RestoreBackupSheet", () => ({ RestoreBackupSheet: () => null }));
vi.mock("@/components/app/ListShareSheet", () => ({ ListShareSheet: () => null }));
import { Route as SettingsRoute } from "@/routes/ajustes";
import { Route as DrawsRoute } from "@/routes/sorteios";
import { Route as NamesRoute } from "@/routes/nomes";
import { ConfirmButton } from "@/components/app/ConfirmButton";
let data: ReturnType<typeof createSeedData>;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.save.mockReset();
  data = createSeedData();
  mocks.store.mockImplementation(() => ({
    data,
    current: data.draws[0],
    canEdit: true,
    updateSettings: mocks.save,
    updateDraw: mocks.save,
    selectDraw: mocks.save,
    deleteDraw: mocks.save,
    eraseAll: mocks.save,
  }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function page(route: typeof SettingsRoute | typeof DrawsRoute | typeof NamesRoute) {
  const Page = route.options.component;
  if (!Page) throw Error("missing page");
  render(<Page />);
}
it("a confirmation submits only once while its Cloud save is pending", async () => {
  let finish: () => void = () => {};
  mocks.save.mockReturnValue(
    new Promise<void>((r) => {
      finish = r;
    }),
  );
  render(<ConfirmButton onConfirm={mocks.save}>Apagar</ConfirmButton>);
  fireEvent.click(screen.getByRole("button"));
  fireEvent.click(screen.getByRole("button"));
  fireEvent.click(screen.getByRole("button"));
  expect(mocks.save).toHaveBeenCalledOnce();
  expect(screen.getByRole("button")).toBeDisabled();
  await act(async () => finish());
  expect(screen.getByRole("button")).toBeEnabled();
});
it("Usar na roleta waits for saved selection and does not navigate on failure", async () => {
  data.draws.push(createDraw({ title: "Segundo" }));
  let finish: (v: boolean) => void = () => {};
  mocks.save.mockReturnValue(
    new Promise<boolean>((r) => {
      finish = r;
    }),
  );
  page(DrawsRoute);
  fireEvent.click(screen.getByRole("button", { name: "Usar na roleta" }));
  expect(mocks.navigate).not.toHaveBeenCalled();
  await act(async () => finish(false));
  expect(mocks.navigate).not.toHaveBeenCalled();
  mocks.save.mockResolvedValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Usar na roleta" }));
  await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/" }));
});
it("volume saves only the release position and rolls audio back on failed save", async () => {
  mocks.save.mockResolvedValue(false);
  page(SettingsRoute);
  const slider = screen.getByLabelText("Volume");
  fireEvent.change(slider, { target: { value: "20" } });
  fireEvent.change(slider, { target: { value: "35" } });
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.volume).toHaveBeenLastCalledWith(0.35);
  fireEvent.blur(slider);
  await waitFor(() => expect(mocks.save).toHaveBeenCalledWith({ volume: 0.35 }));
  await waitFor(() => expect(mocks.volume).toHaveBeenLastCalledWith(0.8));
});
it("volume success leaves audio at the saved release position", async () => {
  mocks.save.mockImplementation(async ({ volume }) => {
    data.settings.volume = volume;
    return true;
  });
  page(SettingsRoute);
  fireEvent.change(screen.getByLabelText("Volume"), { target: { value: "65" } });
  fireEvent.blur(screen.getByLabelText("Volume"));
  await waitFor(() => expect(mocks.volume).toHaveBeenLastCalledWith(0.65));
  expect(data.settings.volume).toBe(0.65);
});
it("offline backup downloads the last loaded data without a Cloud write", () => {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
  mocks.store.mockImplementation(() => ({ data, canEdit: false, updateSettings: mocks.save }));
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(mocks.download);
  const objectUrl = vi.spyOn(URL, "createObjectURL");
  page(SettingsRoute);
  fireEvent.click(screen.getByRole("button", { name: "Salvar cópia" }));
  expect(mocks.download).toHaveBeenCalledOnce();
  expect(objectUrl).toHaveBeenCalledWith(expect.any(Blob));
  expect(mocks.save).not.toHaveBeenCalled();
  Object.defineProperty(navigator, "onLine", { configurable: true, value: true });
});
it("removing a name keeps it visible until Cloud confirms", async () => {
  let finish: (v: boolean) => void = () => {};
  mocks.save.mockReturnValue(
    new Promise<boolean>((r) => {
      finish = r;
    }),
  );
  page(NamesRoute);
  fireEvent.click(screen.getByRole("button", { name: "Tirar Ana Paula" }));
  expect(screen.getByText("Ana Paula")).toBeVisible();
  expect(screen.getByRole("button", { name: "Tirar Ana Paula" })).toBeDisabled();
  await act(async () => finish(false));
  expect(screen.getByText("Ana Paula")).toBeVisible();
});

it("Ajustes mostra agenda sem iniciar sorteio ou importar conversa", () => {
  page(SettingsRoute);
  expect(screen.getByRole("heading", { name: /Agenda de participantes/ })).toBeVisible();
  expect(screen.getByRole("button", { name: "Importar agenda (.vcf)" })).toBeEnabled();
  expect(mocks.save).not.toHaveBeenCalled();
});
