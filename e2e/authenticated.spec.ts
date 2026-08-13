import { expect, test } from "@playwright/test";

const studentStorage = process.env.E2E_STUDENT_STORAGE;
const adminStorage = process.env.E2E_ADMIN_STORAGE;

test.describe("aluno autenticado", () => {
  test.skip(!studentStorage, "Defina E2E_STUDENT_STORAGE com o estado autenticado do Supabase.");
  test.use({ storageState: studentStorage });

  test("não abre a área administrativa", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("uma falha ao salvar não avança a aula", async ({ page }) => {
    await page.route("**/api/progress", (route) => route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Falha simulada" }) }));
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Minhas aulas" }).first().click();
    const heading = page.getByRole("heading", { level: 2 }).filter({ hasText: "Apresentações e cumprimentos" });
    await expect(heading).toBeVisible();
    await page.getByRole("button", { name: "Concluir aula" }).click();
    await expect(heading).toBeVisible();
  });

  test("menu móvel fecha com Escape e devolve o foco", async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes("mobile"));
    await page.goto("/dashboard");
    const trigger = page.getByRole("button", { name: /Abrir aulas/ });
    await trigger.click();
    await expect(page.getByRole("dialog", { name: "Aulas publicadas" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Aulas publicadas" })).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

test.describe("administrador autenticado", () => {
  test.skip(!adminStorage, "Defina E2E_ADMIN_STORAGE com o estado autenticado do Supabase.");
  test.use({ storageState: adminStorage });

  test("abre a gestão de acessos", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "Gerenciar acessos" })).toBeVisible();
  });
});
