import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import { aguardarAnimalNoBanco, brincoRegex, removerAnimalPelaApi } from './fixtures/reproducao';

const toDateInput = (monthsAgo: number): string => {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() - monthsAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

test('classificar animais pelas novas faixas de idade e remover denominações antigas do filtro', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const femaleBrinco = `E2E-NOVILHA-${Date.now()}`;
  const maleBrinco = `E2E-TOURO-${Date.now()}`;

  try {
    await page.goto('/animais');

    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(femaleBrinco);
    await page.locator('#data_nascimento').fill(toDateInput(10));
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${femaleBrinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
    await aguardarAnimalNoBanco(page, femaleBrinco);

    await page.locator('#search-animais').fill(femaleBrinco);
    const femaleRow = page.getByRole('row', { name: brincoRegex(femaleBrinco) });
    await expect(femaleRow).toBeVisible({ timeout: 45000 });
    await expect(femaleRow.getByText('novilha', { exact: true })).toBeVisible();
    await femaleRow.click();
    const femaleHeading = page.getByRole('heading', { name: femaleBrinco, exact: true });
    await expect(femaleHeading).toBeVisible();
    await expect(page.getByTestId('animal-classification')).toContainText('novilha');
    await page.getByRole('button', { name: 'Fechar (Esc)' }).click();

    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(maleBrinco);
    await page.locator('#sexo').click();
    await page.getByRole('option', { name: 'Macho' }).click();
    await page.locator('#data_nascimento').fill(toDateInput(25));
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${maleBrinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
    await aguardarAnimalNoBanco(page, maleBrinco);

    await page.locator('#search-animais').fill(maleBrinco);
    const maleRow = page.getByRole('row', { name: brincoRegex(maleBrinco) });
    await expect(maleRow).toBeVisible({ timeout: 45000 });
    await expect(maleRow.getByText('touro', { exact: true })).toBeVisible();
    await maleRow.click();
    const maleHeading = page.getByRole('heading', { name: maleBrinco, exact: true });
    await expect(maleHeading).toBeVisible();
    await expect(page.getByTestId('animal-classification')).toContainText('touro');
    await page.getByRole('button', { name: 'Fechar (Esc)' }).click();

    await page.locator('#filter-tipo').click();
    await expect(page.getByRole('option', { name: 'Matriz', exact: true })).toHaveCount(0);
    await expect(page.getByRole('option', { name: 'Novilho', exact: true })).toHaveCount(0);
  } finally {
    await removerAnimalPelaApi(page, femaleBrinco);
    await removerAnimalPelaApi(page, maleBrinco);
  }
});
