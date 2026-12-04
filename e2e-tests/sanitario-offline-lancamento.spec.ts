import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  aguardarManejoSanitarioNoBanco,
  removerManejoSanitarioPelaApi,
} from './fixtures/reproducao';

/** Data local no formato aceito por inputs do tipo date. */
const toDateInput = (data: Date): string => (
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
);

/**
 * O manejo sanitário também é lançado no campo, sem sinal. O lançamento precisa ser aceito
 * sem acesso ao Supabase e enviado quando a conexão voltar.
 */
test('lançar manejo sanitário sem conexão e enviar quando a conexão volta', async ({ page }) => {
  test.setTimeout(300_000);
  await signIn(page);

  const nomeManejo = `Manejo E2E ${Date.now()}`;
  const hoje = toDateInput(new Date());

  // O cache offline (duas primeiras páginas) precisa estar baixado antes de perder a conexão.
  await expect(page.getByText('Dados offline atualizados')).toBeVisible({ timeout: 180000 });

  // Reproduz o campo sem sinal: o app continua aberto, mas o Supabase não responde.
  await page.route(/zipoizwadfyatilohcon\.supabase\.co/, (route) => route.abort());

  await page.goto('/sanitario');
  await page.getByRole('button', { name: 'Novo Manejo' }).click();
  await page.locator('#data_manejo_input').fill(hoje);
  await page.locator('#nome_lote_input').fill(nomeManejo);
  await page.getByRole('button', { name: 'Salvar Manejo' }).click();
  await expect(page.getByText('Manejo sanitário registrado em andamento!')).toBeVisible({ timeout: 60000 });

  // O manejo aparece na aba "Em Andamento" mesmo sem conexão (aguardando envio).
  await expect(page.getByText(nomeManejo)).toBeVisible({ timeout: 60000 });

  // A conexão volta: a fila do app envia o manejo para o banco.
  await page.unroute(/zipoizwadfyatilohcon\.supabase\.co/);
  await aguardarManejoSanitarioNoBanco(page, nomeManejo);

  await removerManejoSanitarioPelaApi(page, nomeManejo);
});
