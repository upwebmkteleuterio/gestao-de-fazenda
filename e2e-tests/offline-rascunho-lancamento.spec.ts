import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';

/**
 * O lançamento é feito no campo, onde o sinal cai no meio do preenchimento. Como a criação
 * continua liberada offline, o painel de novo lançamento não pode fechar nem descartar o que
 * já foi digitado quando a conexão cai.
 */
test('mantém o lançamento reprodutivo em andamento quando a conexão cai', async ({ page, context }) => {
  test.setTimeout(180_000);
  await signIn(page);

  await page.goto('/reproducao');
  await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
  await page.getByRole('button', { name: 'Digitar Manualmente' }).click();

  const brinco = `E2E RASCUNHO REP ${Date.now()}`;
  await page.locator('#iatf_matriz').fill(brinco);

  // O sinal cai enquanto o formulário está aberto.
  await context.setOffline(true);

  // O painel continua aberto e o rascunho permanece.
  await expect(page.getByRole('button', { name: 'Salvar Lançamento' })).toBeVisible();
  await expect(page.locator('#iatf_matriz')).toHaveValue(brinco);

  await context.setOffline(false);
});

test('mantém o manejo sanitário em andamento quando a conexão cai', async ({ page, context }) => {
  test.setTimeout(180_000);
  await signIn(page);

  await page.goto('/sanitario');
  await page.getByRole('button', { name: 'Novo Manejo' }).first().click();

  const nomeManejo = `Manejo Rascunho ${Date.now()}`;
  await page.locator('#nome_lote_input').fill(nomeManejo);

  // O sinal cai enquanto o formulário está aberto.
  await context.setOffline(true);

  // O painel continua aberto e o rascunho permanece.
  await expect(page.getByRole('button', { name: 'Salvar Manejo' })).toBeVisible();
  await expect(page.locator('#nome_lote_input')).toHaveValue(nomeManejo);

  await context.setOffline(false);
});
