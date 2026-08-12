import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a demonstração informa o escopo beta sem expor aulas", async ({ page }) => {
  const browserErrors: string[] = [];
  page.on("console", (message) => { if (message.type() === "error") browserErrors.push(message.text()); });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  await page.goto("/preview");
  await expect(page.getByRole("heading", { name: "Veja o que já está publicado." })).toBeVisible();
  await expect(page.getByText("12 aulas ·", { exact: false })).toBeVisible();
  await expect(page.getByText("10 aulas ·", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: /apostila/i })).toHaveCount(0);
  expect(browserErrors).toEqual([]);
});

test("páginas públicas não têm violações críticas de acessibilidade", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".landing-card")).toHaveCSS("opacity", "1");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("uma pessoa não autenticada não salva progresso nem baixa apostila", async ({ request }) => {
  const progress = await request.put("/api/progress", {
    data: { courseId: "immersion", lessonId: "i-01", completed: true, positionSeconds: 1, studySeconds: 1 }
  });
  expect(progress.ok()).toBe(false);

  const legacyMaterial = await request.get("/apostilas/i-01.pdf");
  expect(legacyMaterial.status()).toBe(404);
  const protectedMaterial = await request.get("/api/materials/i-01");
  expect(protectedMaterial.ok()).toBe(false);
});
