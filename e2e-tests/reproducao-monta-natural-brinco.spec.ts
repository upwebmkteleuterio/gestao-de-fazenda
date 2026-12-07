import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  brincoSemEspacos,
  cadastrarMatrizComIatf,
  removerEventoEMatriz,
} from './fixtures/reproducao';

test('identificar uma matriz da monta natural pelo brinco', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const brinco = `E2E MN ${Date.now()}`;
  await cadastrarMatrizComIatf(page, brinco, 'PO');

  await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
  await page.getByRole('button', { name: 'Monta Natural' }).click();
  await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
  await page.locator('#monta_matriz').fill(brincoSemEspacos(brinco));

  // Ao digitar o brinco exato a matriz vira uma etiqueta e o campo esvazia para permitir
  // digitar a próxima, mantendo a identificação visível.
  await expect(page.getByText(/Matriz identificada no rebanho/)).toBeVisible();
  await expect(page.locator('#monta_matriz')).toHaveValue('');
  await expect(page.getByTestId('matrizes-selecionadas')).toContainText(`Brinco #${brinco}`);

  await removerEventoEMatriz(page, brinco);
});
