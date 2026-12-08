import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  CATEGORIA_LABELS,
  removerAnimalPelaApi,
  selecionarNoSelect,
} from './fixtures/reproducao';

/** Data local no formato aceito por inputs do tipo date. */
const toDateInput = (data: Date): string => (
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
);

/**
 * O cliente pediu que, no relatório de pesagens por "Animais individuais", a lista de escolha
 * mostre apenas animais que JÁ TÊM pesagem registrada (para escolher entre eles) e que a busca
 * sirva para adicionar novos. Animal sem nenhuma pesagem não pode aparecer, porque o relatório
 * não teria o que exibir para ele.
 */
test('listar apenas animais com pesagem ao escolher no relatório de pesagens', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const stamp = Date.now();
  const brincoA = `E2E REL A ${stamp}`;
  const brincoB = `E2E REL B ${stamp}`;
  const brincoSemPesagem = `E2E REL C ${stamp}`;

  const cadastrarAnimal = async (brinco: string) => {
    await page.goto('/animais');
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(brinco);
    await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
  };

  const registrarPesagem = async (brinco: string) => {
    await page.goto('/pesagens');
    await page.getByRole('button', { name: 'Nova Pesagem' }).click();
    await page.locator('#animal_combobox').fill(brinco);
    await page.getByRole('option', { name: new RegExp(brinco) }).click();
    await page.locator('#data_pesagem').fill(toDateInput(new Date()));
    await page.locator('#peso_kg').fill('250');
    await page.getByRole('button', { name: 'Salvar Pesagem' }).click();
    await expect(page.getByText(`Pesagem do animal ${brinco} salva com sucesso!`)).toBeVisible({ timeout: 45000 });
  };

  try {
    await cadastrarAnimal(brincoA);
    await cadastrarAnimal(brincoB);
    await cadastrarAnimal(brincoSemPesagem);

    await registrarPesagem(brincoA);
    await registrarPesagem(brincoB);

    await page.goto('/relatorios?tab=pesagens');

    const selecionados = page.getByTestId('relatorio-animais-selecionados');
    const resultados = page.getByTestId('relatorio-animais-busca');
    await expect(selecionados).toBeVisible({ timeout: 45000 });
    await expect(selecionados).toContainText('Nenhum animal selecionado ainda');

    // Animal sem nenhuma pesagem não aparece para escolha.
    await page.locator('#busca-animal-pesagem').fill(brincoSemPesagem);
    await expect(resultados).toContainText('Nenhum animal com pesagens encontrado');
    await expect(resultados).not.toContainText(brincoSemPesagem);

    // Animal com pesagem pode ser adicionado à seleção.
    await page.locator('#busca-animal-pesagem').fill(brincoA);
    await resultados.getByRole('button', { name: new RegExp(brincoA) }).click();
    await expect(selecionados).toContainText(`Brinco #${brincoA}`);

    await page.locator('#busca-animal-pesagem').fill(brincoB);
    await resultados.getByRole('button', { name: new RegExp(brincoB) }).click();
    await expect(selecionados).toContainText(`Brinco #${brincoA}`);
    await expect(selecionados).toContainText(`Brinco #${brincoB}`);

    // Remover um animal tira apenas ele da lista de selecionados.
    await page.getByRole('button', { name: `Remover brinco ${brincoA}` }).click();
    await expect(selecionados).not.toContainText(`Brinco #${brincoA}`);
    await expect(selecionados).toContainText(`Brinco #${brincoB}`);
  } finally {
    await removerAnimalPelaApi(page, brincoA);
    await removerAnimalPelaApi(page, brincoB);
    await removerAnimalPelaApi(page, brincoSemPesagem);
  }
});
