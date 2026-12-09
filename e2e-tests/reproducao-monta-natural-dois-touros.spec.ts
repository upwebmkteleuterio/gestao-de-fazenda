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

/**
 * O cliente precisa lançar dois touros no MESMO dia para cobrir um lote de vacas. Como o banco
 * não permite dois lançamentos do mesmo animal/protocolo/data, os dois touros precisam entrar no
 * mesmo lançamento de Monta Natural.
 */
test('lançar dois touros no mesmo registro de Monta Natural', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const timestamp = Date.now();
  const matrizBrinco = `E2E MN2 MATRIZ ${timestamp}`;
  const touroABrinco = `E2E MN2 TOURO A ${timestamp}`;
  const touroBBrinco = `E2E MN2 TOURO B ${timestamp}`;

  const nascimentoAdulto = new Date();
  nascimentoAdulto.setFullYear(nascimentoAdulto.getFullYear() - 3);

  const cadastrarMatriz = async () => {
    await page.goto('/animais');
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(matrizBrinco);
    await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${matrizBrinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45_000 });
    await aguardarAnimalNoBanco(page, matrizBrinco);
  };

  // Um macho sem data de nascimento é classificado como bezerro e não entra na lista de
  // touros; a idade adulta garante a classificação como "touro".
  const cadastrarTouro = async (brinco: string) => {
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(brinco);
    await page.locator('#data_nascimento').fill(dateInput(nascimentoAdulto));
    await selecionarNoSelect(page, 'sexo', 'Macho');
    await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45_000 });
    await aguardarAnimalNoBanco(page, brinco);
  };

  try {
    await cadastrarMatriz();
    await cadastrarTouro(touroABrinco);
    await cadastrarTouro(touroBBrinco);

    await page.goto('/reproducao');
    await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
    await page.getByRole('button', { name: 'Monta Natural' }).click();

    await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
    await page.locator('#monta_matriz').fill(brincoSemEspacos(matrizBrinco));
    await expect(page.getByText(/Matriz identificada no rebanho/)).toBeVisible({ timeout: 45_000 });

    await page.locator('#monta_data').fill(dateInput(new Date()));

    // Primeiro touro escolhido na lista de sugestões.
    await page.locator('#monta_touro').fill(touroABrinco);
    const sugestoes = page.getByTestId('monta-touro-sugestoes');
    await expect(sugestoes).toBeVisible();
    await sugestoes.getByRole('option', { name: brincoRegex(touroABrinco) }).click();
    await expect(page.locator('#monta_touro')).toHaveValue('');

    // Segundo touro informado digitando o brinco e usando o botão de adicionar.
    await page.locator('#monta_touro').fill(touroBBrinco);
    await page.getByTestId('monta-touro-adicionar').click();
    await expect(page.locator('#monta_touro')).toHaveValue('');

    const etiquetas = page.getByTestId('monta-touros-selecionados');
    await expect(etiquetas).toContainText(`Brinco #${touroABrinco}`);
    await expect(etiquetas).toContainText(`Brinco #${touroBBrinco}`);

    await page.getByRole('button', { name: 'Salvar Lançamento' }).click();
    await expect(page.getByText(/1 registro\(s\) de Monta Natural lançado\(s\) com sucesso!/)).toBeVisible({ timeout: 45_000 });

    // O lançamento único guarda os dois touros e a listagem mostra os dois brincos.
    await page.locator('#search_matriz').fill(matrizBrinco);
    const evento = page.getByRole('row', { name: brincoRegex(matrizBrinco) });
    await expect(evento).toBeVisible({ timeout: 45_000 });
    await expect(evento).toContainText(touroABrinco);
    await expect(evento).toContainText(touroBBrinco);
  } finally {
    await removerEventoEMatriz(page, matrizBrinco);
    await removerAnimalPelaApi(page, touroABrinco);
    await removerAnimalPelaApi(page, touroBBrinco);
  }
});
