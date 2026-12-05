import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import { aguardarAnimalNoBanco, brincoRegex, removerAnimalPelaApi } from './fixtures/reproducao';

test('salvar e exibir o nome na ficha do animal', async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page);

  const brinco = `E2E-NOME-${Date.now()}`;
  const nome = 'Mimosa';

  try {
    await page.goto('/animais');
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(brinco);
    await page.getByLabel('Nome').fill(nome);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
    await aguardarAnimalNoBanco(page, brinco);

    await page.locator('#search-animais').fill(brinco);
    const row = page.getByRole('row', { name: brincoRegex(brinco) });
    await expect(row).toBeVisible({ timeout: 45000 });
    await row.click();
    await expect(page.getByRole('heading', { name: brinco, exact: true })).toBeVisible();
    await expect(page.getByText(nome, { exact: true })).toBeVisible();
  } finally {
    await removerAnimalPelaApi(page, brinco);
  }
});
