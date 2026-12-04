import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  brincoRegex,
  cadastrarMatrizComIatf,
  removerEventoEMatriz,
} from './fixtures/reproducao';

test('mostrar IATF e touro no histórico reprodutivo da ficha do animal', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const brinco = `E2E HIST ${Date.now()}`;
  await cadastrarMatrizComIatf(page, brinco, 'PO');

  await page.goto('/animais');
  await page.locator('#search-animais').fill(brinco);
  const linhaAnimal = page.getByRole('row', { name: brincoRegex(brinco) });
  await expect(linhaAnimal).toBeVisible({ timeout: 45000 });
  await linhaAnimal.click();
  await expect(page.getByRole('heading', { name: brinco, exact: true })).toBeVisible();

  const historico = page.getByRole('region', { name: 'Histórico Reprodutivo' });
  await expect(historico.getByText('IATF', { exact: true })).toBeVisible();
  await expect(historico.getByText(new Date().toLocaleDateString('pt-BR'), { exact: true })).toBeVisible();
  await expect(historico.getByText('Touro E2E', { exact: true })).toBeVisible();

  await removerEventoEMatriz(page, brinco);
});
