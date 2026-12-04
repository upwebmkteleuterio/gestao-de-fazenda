import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import { aguardarAnimalNoBanco, brincoRegex, removerAnimalPelaApi } from './fixtures/reproducao';

test('voltar para a ficha da mãe pela pilha de fichas abertas', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const motherBrinco = `E2E-MAE-${Date.now()}`;
  const childBrinco = `E2E-FILHO-${Date.now()}`;

  const criarAnimal = async (brinco: string, mae?: string) => {
    await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
    await page.locator('#brinco').fill(brinco);
    if (mae) {
      await page.locator('#mae_id').fill(mae);
      await page.getByRole('button', { name: new RegExp(mae) }).click();
    }
    await page.getByRole('button', { name: 'Salvar Animal' }).click();
    await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
  };

  await page.goto('/animais');
  await criarAnimal(motherBrinco);
  // A busca de mãe e a lista de filhos consultam o banco: espere a sincronização do cadastro.
  await aguardarAnimalNoBanco(page, motherBrinco);
  await criarAnimal(childBrinco, motherBrinco);
  await aguardarAnimalNoBanco(page, childBrinco);

  // Abrir a ficha da mãe e navegar até a ficha do filho.
  await page.locator('#search-animais').fill(motherBrinco);
  const motherRow = page.getByRole('row', { name: brincoRegex(motherBrinco) });
  await expect(motherRow).toBeVisible({ timeout: 45000 });
  await motherRow.click();
  await expect(page.getByRole('heading', { name: motherBrinco, exact: true })).toBeVisible();

  const childEntry = page.getByRole('button', { name: new RegExp(childBrinco) });
  await expect(childEntry).toBeVisible({ timeout: 45000 });
  await childEntry.click();
  await expect(page.getByRole('heading', { name: childBrinco, exact: true })).toBeVisible();

  const voltarParaMae = page.getByRole('button', {
    name: `Voltar para a ficha do animal anterior #${motherBrinco}`,
  });
  await expect(voltarParaMae).toBeVisible();
  await voltarParaMae.click();
  await expect(page.getByRole('heading', { name: motherBrinco, exact: true })).toBeVisible();

  // Fechar pelo Esc, pelo X e pelo fundo também volta um passo na pilha.
  const irParaFilho = async () => {
    await page.getByRole('button', { name: new RegExp(childBrinco) }).click();
    await expect(page.getByRole('heading', { name: childBrinco, exact: true })).toBeVisible();
  };

  await irParaFilho();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: motherBrinco, exact: true })).toBeVisible();

  await irParaFilho();
  await page.getByRole('button', { name: 'Fechar (Esc)' }).click();
  await expect(page.getByRole('heading', { name: motherBrinco, exact: true })).toBeVisible();

  await irParaFilho();
  await page.getByTestId('slide-panel-backdrop').click({ position: { x: 10, y: 10 } });
  await expect(page.getByRole('heading', { name: motherBrinco, exact: true })).toBeVisible();

  // Sem ficha anterior, o X fecha o painel de verdade.
  await page.getByRole('button', { name: 'Fechar (Esc)' }).click();
  await expect(page.getByRole('heading', { name: motherBrinco, exact: true })).toHaveCount(0);

  const removerAnimal = async (brinco: string) => {
    await page.locator('#search-animais').fill(brinco);
    const row = page.getByRole('row', { name: brincoRegex(brinco) });
    await expect(row).toBeVisible({ timeout: 45000 });
    await row.getByRole('button', { name: 'Excluir' }).click();
    await page.getByRole('button', { name: 'Sim, Excluir' }).click();
    await expect(page.getByText(/excluído com sucesso/).first()).toBeVisible({ timeout: 45000 });
    await expect(row).toHaveCount(0);
    await removerAnimalPelaApi(page, brinco);
  };

  await removerAnimal(childBrinco);
  await removerAnimal(motherBrinco);
});
