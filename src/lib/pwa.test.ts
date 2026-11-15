import { describe, expect, it } from "vitest";

import { isPreviewHost } from "./pwa";

describe("modo sem internet", () => {
  it("nunca liga nas telas de prévia do Lovable", () => {
    expect(isPreviewHost("id-preview--01ff49d9-d33e-4009-a170-828bf0f0394b.lovable.app")).toBe(
      true,
    );
    expect(isPreviewHost("preview--roleta.lovable.app")).toBe(true);
    expect(isPreviewHost("project--01ff49d9-d33e-4009-a170-828bf0f0394b-dev.lovable.app")).toBe(
      true,
    );
    expect(isPreviewHost("abc.lovableproject.com")).toBe(true);
  });

  it("liga no app publicado", () => {
    expect(isPreviewHost("coletividade-golden-spin.lovable.app")).toBe(false);
  });
});
