import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  brincoRegex,
  brincoSemEspacos,
  cadastrarMatrizComIatf,
  removerEventoEMatriz,
} from './fixtures/reproducao';

test('selecionar uma matriz pelas sugestões de brinco no lançamento IATF', async ({ page }) => {
  test.setTimeout(240_000);

  await signIn(page);

  const brinco = `E2E SUG ${Date.now()}`;
  await cadastrarMatrizComIatf(page, brinco, 'PO');

  await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
  await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
  // Digitar o brinco COMPLETO já adiciona a matriz (vira etiqueta) e esvazia o campo. Para
  // exercitar a escolha pela lista de sugestões, digitamos apenas um trecho do brinco.
  const trecho = brincoSemEspacos(brinco).slice(0, -3);
  await page.locator('#iatf_matriz').fill(trecho);

  const dropdown = page.getByTestId('matriz-sugestoes');
  await expect(dropdown).toBeVisible();

  const inputBox = await page.locator('#iatf_matriz').boundingBox();
  const dropdownBox = await dropdown.boundingBox();
  expect(inputBox).not.toBeNull();
  expect(dropdownBox).not.toBeNull();
  expect(dropdownBox!.y).toBeGreaterThanOrEqual(inputBox!.y + inputBox!.height - 2);

  const opcao = dropdown.getByRole('option', { name: brincoRegex(brinco) });
  await expect(opcao).toBeVisible();
  await opcao.click();

  // Ao escolher a sugestão a matriz vira uma etiqueta e o campo esvazia para permitir
  // digitar a próxima, sem perder a identificação já feita.
  await expect(page.locator('#iatf_matriz')).toHaveValue('');
  await expect(page.getByTestId('matrizes-selecionadas')).toContainText(`Brinco #${brinco}`);
  await expect(page.getByText(/Matriz identificada no rebanho/)).toBeVisible();

  await removerEventoEMatriz(page, brinco);
});
