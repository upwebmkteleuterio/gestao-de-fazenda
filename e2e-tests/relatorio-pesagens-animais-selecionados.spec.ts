import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  CATEGORIA_LABELS,
  removerAnimalPelaApi,
  selecionarNoSelect,
} from './fixtures/reproducao';

/**
 * O cliente pediu que, no relatório de pesagens por "Animais individuais", a lista mostre
 * apenas os animais JÁ SELECIONADOS (com opção de remover) e que a busca sirva para
 * adicionar novos — em vez de listar todo o rebanho.
 */
test('selecionar mais de um animal no relatório de pesagens', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const stamp = Date.now();
  const brincoA = `E2E REL A ${stamp}`;
  const brincoB = `E2E REL B ${stamp}`;

  const cadastrarAnimal = async (brinco: string) => {
    await page.goto('/animais');
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(brinco);
    await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
  };

  try {
    await cadastrarAnimal(brincoA);
    await cadastrarAnimal(brincoB);

    await page.goto('/relatorios?tab=pesagens');

    const selecionados = page.getByTestId('relatorio-animais-selecionados');
    await expect(selecionados).toBeVisible({ timeout: 45000 });
    await expect(selecionados).toContainText('Nenhum animal selecionado ainda');

    const adicionarAnimal = async (brinco: string) => {
      await page.locator('#busca-animal-pesagem').fill(brinco);
      const resultados = page.getByTestId('relatorio-animais-busca');
      await expect(resultados).toBeVisible();
      await resultados.getByRole('button', { name: new RegExp(brinco) }).click();
    };

    await adicionarAnimal(brincoA);
    await expect(selecionados).toContainText(`Brinco #${brincoA}`);

    await adicionarAnimal(brincoB);
    await expect(selecionados).toContainText(`Brinco #${brincoA}`);
    await expect(selecionados).toContainText(`Brinco #${brincoB}`);

    // O animal já selecionado não aparece mais como opção de busca.
    await page.locator('#busca-animal-pesagem').fill(brincoA);
    await expect(page.getByTestId('relatorio-animais-busca')).not.toContainText(`Brinco #${brincoA}`);

    // Com animais selecionados o relatório pode ser gerado.
    await expect(page.getByRole('button', { name: 'Gerar Relatório' })).toBeEnabled();

    // Remover um animal tira apenas ele da lista de selecionados.
    await page.getByRole('button', { name: `Remover brinco ${brincoA}` }).click();
    await expect(selecionados).not.toContainText(`Brinco #${brincoA}`);
    await expect(selecionados).toContainText(`Brinco #${brincoB}`);
  } finally {
    await removerAnimalPelaApi(page, brincoA);
    await removerAnimalPelaApi(page, brincoB);
  }
});
