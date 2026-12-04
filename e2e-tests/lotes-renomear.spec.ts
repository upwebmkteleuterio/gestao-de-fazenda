import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import { aguardarAnimalNoBanco, brincoRegex, removerAnimalPelaApi } from './fixtures/reproducao';

test('renomear lote e confirmar o novo nome na lista', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const brinco = `E2E-LOTE-${Date.now()}`;
  const nomeOriginal = `Lote E2E ${Date.now()}`;
  // O novo nome não pode conter o antigo: a asserção de que o nome antigo saiu da lista
  // casaria com a linha renomeada.
  const nomeAtualizado = `Lote Renomeado ${Date.now()}`;

  await page.goto('/animais');
  await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
  await page.locator('#brinco').fill(brinco);
  await page.getByRole('button', { name: 'Salvar Animal' }).click();
  await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
  // A validação do lote consulta o banco, então o animal precisa já estar sincronizado.
  await aguardarAnimalNoBanco(page, brinco);

  await page.goto('/lotes');
  await page.getByRole('button', { name: 'Novo Lote' }).click();
  await page.locator('#input-novo-lote-nome').fill(nomeOriginal);
  await page.locator('#input-novo-lote-animal').fill(brinco);
  await page.getByRole('option', { name: new RegExp(`Brinco: ${brinco}`) }).click();

  // O animal precisa estar selecionado, senão o lote não é criado.
  await expect(page.getByRole('button', { name: `Remover animal ${brinco}` })).toBeVisible();

  // A criação do lote recusa animais que ainda estão na fila de sincronização ("Aguardando a
  // sincronização dos animais vinculados ao lote."). O animal chega ao banco antes de a fila
  // local ser limpa, então o teste tenta de novo até a fila liberar.
  const sucessoLote = page.getByText(`Lote "${nomeOriginal}" criado com sucesso!`);
  for (let tentativa = 0; tentativa < 8; tentativa += 1) {
    await page.getByRole('button', { name: 'Criar Lote' }).click();
    const resultado = await Promise.race([
      sucessoLote.waitFor({ state: 'visible', timeout: 15000 }).then(() => 'sucesso' as const).catch(() => 'sem-resposta' as const),
      page.getByText('Erro ao criar lote.').waitFor({ state: 'visible', timeout: 15000 }).then(() => 'erro' as const).catch(() => 'sem-resposta' as const),
    ]);
    if (resultado === 'sucesso') break;
    await page.waitForTimeout(3000);
  }
  await expect(sucessoLote).toBeVisible({ timeout: 45000 });

  let loteRow = page.getByRole('row', { name: new RegExp(nomeOriginal) });
  await expect(loteRow).toBeVisible({ timeout: 45000 });

  await page.getByRole('button', { name: `Renomear lote ${nomeOriginal}` }).click();
  await page.locator('#input-renomear-lote').fill(nomeAtualizado);
  await page.getByRole('button', { name: 'Salvar Nome' }).click();
  await expect(page.getByText(`Lote "${nomeAtualizado}" atualizado com sucesso!`)).toBeVisible({ timeout: 45000 });

  loteRow = page.getByRole('row', { name: new RegExp(nomeAtualizado) });
  await expect(loteRow).toBeVisible({ timeout: 45000 });
  await expect(page.getByRole('row', { name: new RegExp(nomeOriginal) })).toHaveCount(0);

  await loteRow.locator('[id^="btn-excluir-lote-"]').click();
  await page.getByRole('button', { name: 'Sim, Excluir Lote' }).click();
  await expect(page.getByText(`Lote "${nomeAtualizado}" excluído.`)).toBeVisible({ timeout: 45000 });
  await expect(loteRow).toHaveCount(0);

  await page.goto('/animais');
  await page.locator('#search-animais').fill(brinco);
  const animalRow = page.getByRole('row', { name: brincoRegex(brinco) });
  await expect(animalRow).toBeVisible({ timeout: 45000 });
  await animalRow.getByRole('button', { name: 'Excluir' }).click();
  await page.getByRole('button', { name: 'Sim, Excluir' }).click();
  await expect(page.getByText(/excluído com sucesso/).first()).toBeVisible({ timeout: 45000 });
  await expect(animalRow).toHaveCount(0);
  await removerAnimalPelaApi(page, brinco);
});
