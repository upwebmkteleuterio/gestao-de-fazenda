import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';

/**
 * O cliente reportou que o filtro de tipos da tela de Pesagens não oferecia as categorias
 * Bezerra, Novilha e Garrote.
 */
test('filtrar pesagens por todas as categorias do rebanho', async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);

  await page.goto('/pesagens');

  const filtro = page.locator('#filter-tipo');
  await expect(filtro).toBeVisible({ timeout: 45000 });

  await filtro.click();
  for (const label of ['Vaca', 'Novilha', 'Bezerra', 'Bezerro', 'Garrote', 'Touro']) {
    await expect(page.getByRole('option', { name: label })).toBeVisible();
  }

  await page.getByRole('option', { name: 'Novilha' }).click();
  await expect(filtro).toContainText('Novilha');
});
