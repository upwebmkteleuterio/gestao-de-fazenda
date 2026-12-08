import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  CATEGORIA_LABELS,
  brincoRegex,
  removerAnimalPelaApi,
  selecionarNoSelect,
} from './fixtures/reproducao';

/** Data local no formato aceito por inputs do tipo date. */
const toDateInput = (data: Date): string => (
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
);

/**
 * O cliente pediu um relatório de pesagens que possa ser tirado por animais individuais ou por
 * lote, mostrando as TRÊS últimas pesagens com as datas e o GMD do período.
 */
test('gerar relatório de pesagens com as três últimas pesagens e o GMD', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const brinco = `E2E PES ${Date.now()}`;
  const hoje = new Date();
  const dataAnterior = new Date();
  dataAnterior.setDate(dataAnterior.getDate() - 30);
  const dataIntermediaria = new Date();
  dataIntermediaria.setDate(dataIntermediaria.getDate() - 15);

  await page.goto('/animais');
  await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
  await page.locator('#brinco').fill(brinco);
  await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
  await page.getByRole('button', { name: 'Salvar Animal' }).click();
  await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });

  const registrarPesagem = async (data: string, peso: string) => {
    await page.goto('/pesagens');
    await page.getByRole('button', { name: 'Nova Pesagem' }).click();
    await page.locator('#animal_combobox').fill(brinco);
    await page.getByRole('option', { name: new RegExp(brinco) }).click();
    await page.locator('#data_pesagem').fill(data);
    await page.locator('#peso_kg').fill(peso);
    await page.getByRole('button', { name: 'Salvar Pesagem' }).click();
    await expect(page.getByText(`Pesagem do animal ${brinco} salva com sucesso!`)).toBeVisible({ timeout: 45000 });
  };

  await registrarPesagem(toDateInput(dataAnterior), '200');
  await registrarPesagem(toDateInput(dataIntermediaria), '250');
  await registrarPesagem(toDateInput(hoje), '260');

  await page.goto('/relatorios?tab=pesagens');
  await page.locator('#busca-animal-pesagem').fill(brinco);
  await page.getByText(`Brinco #${brinco}`).click();
  await page.getByRole('button', { name: 'Gerar Relatório' }).click();

  const linha = page.getByRole('row', { name: brincoRegex(brinco) });
  await expect(linha).toBeVisible({ timeout: 45000 });
  // As três últimas pesagens aparecem, da mais antiga para a mais recente.
  await expect(linha).toContainText('200 kg');
  await expect(linha).toContainText('250 kg');
  await expect(linha).toContainText('260 kg');
  // Padrão (período): (260 - 200) kg em 30 dias = 2,00 kg/dia.
  await expect(linha).toContainText('2,00 kg/dia');
  await expect(linha).toContainText('30 dias');

  // Trocar a opção recalcula o relatório já gerado: (260 - 250) kg em 15 dias = 0,67 kg/dia.
  await page.getByRole('button', { name: '2 últimas pesagens' }).click();
  await expect(linha).toContainText('0,67 kg/dia');
  await expect(linha).toContainText('15 dias');

  await page.goto('/animais');
  await page.locator('#search-animais').fill(brinco);
  const linhaAnimal = page.getByRole('row', { name: brincoRegex(brinco) });
  await expect(linhaAnimal).toBeVisible({ timeout: 45000 });
  await linhaAnimal.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Sim, Excluir' }).click();
  await expect(page.getByText(/excluído com sucesso/).first()).toBeVisible({ timeout: 45000 });
  await removerAnimalPelaApi(page, brinco);
});
