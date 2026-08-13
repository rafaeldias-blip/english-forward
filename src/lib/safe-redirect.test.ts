import { describe, expect, it } from "vitest";
import { getSafeRedirect } from "@/lib/safe-redirect";

describe("getSafeRedirect", () => {
  it("mantém somente caminhos internos", () => {
    expect(getSafeRedirect("/dashboard?course=career")).toBe("/dashboard?course=career");
  });

  it("bloqueia redirecionamentos para outros sites", () => {
    expect(getSafeRedirect("https://example.com")).toBe("/dashboard");
    expect(getSafeRedirect("//example.com")).toBe("/dashboard");
  });
});
