import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  CATEGORIA_LABELS,
  aguardarAnimalNoBanco,
  brincoRegex,
  brincoSemEspacos,
  removerAnimalPelaApi,
  removerEventoEMatriz,
  selecionarNoSelect,
} from './fixtures/reproducao';

const dateInput = (date: Date): string => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

test('buscar touro pelo brinco e salvar a Monta Natural vinculada ao animal', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const timestamp = Date.now();
  const matrizBrinco = `E2E MN MATRIZ ${timestamp}`;
  const touroBrinco = `E2E MN TOURO ${timestamp}`;

  try {
    await page.goto('/animais');
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(matrizBrinco);
    await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${matrizBrinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45_000 });
    await aguardarAnimalNoBanco(page, matrizBrinco);

    // Um macho sem data de nascimento é classificado como bezerro e não entra na lista de
    // touros; a idade adulta garante a classificação como "touro".
    const touroNascimento = new Date();
    touroNascimento.setFullYear(touroNascimento.getFullYear() - 3);
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(touroBrinco);
    await page.locator('#data_nascimento').fill(dateInput(touroNascimento));
    await selecionarNoSelect(page, 'sexo', 'Macho');
    await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${touroBrinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45_000 });
    await aguardarAnimalNoBanco(page, touroBrinco);

    await page.goto('/reproducao');
    await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
    await page.getByRole('button', { name: 'Monta Natural' }).click();

    // Identifica a matriz pelo brinco (o rebanho real tem centenas de matrizes, então a
    // lista não serve para isolar o lançamento do teste).
    await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
    await page.locator('#monta_matriz').fill(brincoSemEspacos(matrizBrinco));
    await expect(page.getByText(/Matriz identificada no rebanho/)).toBeVisible({ timeout: 45_000 });

    await page.locator('#monta_data').fill(dateInput(new Date()));
    await page.locator('#monta_touro').fill(touroBrinco);
    const sugestoes = page.getByTestId('monta-touro-sugestoes');
    await expect(sugestoes).toBeVisible();
    await sugestoes.getByRole('option', { name: brincoRegex(touroBrinco) }).click();
    // Ao escolher a sugestão o touro vira etiqueta e o campo esvazia, liberando o próximo.
    await expect(page.locator('#monta_touro')).toHaveValue('');
    await expect(page.getByTestId('monta-touros-selecionados')).toContainText(`Brinco #${touroBrinco}`);

    await page.getByRole('button', { name: 'Salvar Lançamento' }).click();
    await expect(page.getByText(/1 registro\(s\) de Monta Natural lançado\(s\) com sucesso!/)).toBeVisible({ timeout: 45_000 });

    // O lançamento guarda o touro vinculado e aparece na listagem com o brinco do touro.
    await page.locator('#search_matriz').fill(matrizBrinco);
    const evento = page.getByRole('row', { name: brincoRegex(matrizBrinco) });
    await expect(evento).toBeVisible({ timeout: 45_000 });
    await expect(evento.getByText(touroBrinco, { exact: true })).toBeVisible();
  } finally {
    await removerEventoEMatriz(page, matrizBrinco);
    await removerAnimalPelaApi(page, touroBrinco);
  }
});
