import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  CATEGORIA_LABELS,
  aguardarAnimalNoBanco,
  aguardarEventoReprodutivoNoBanco,
  brincoRegex,
  brincoSemEspacos,
  removerEventoEMatriz,
  selecionarNoSelect,
} from './fixtures/reproducao';

/** Data local no formato aceito por inputs do tipo date. */
const toDateInput = (data: Date): string => (
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
);

/**
 * O cliente lança manejo reprodutivo no campo, muitas vezes sem sinal. O lançamento precisa
 * ser aceito mesmo sem acesso ao Supabase e enviado quando a conexão voltar.
 */
test('lançar evento reprodutivo sem conexão e enviar quando a conexão volta', async ({ page }) => {
  test.setTimeout(300_000);
  await signIn(page);

  const brinco = `E2E OFF REP ${Date.now()}`;
  const hoje = toDateInput(new Date());

  await page.goto('/animais');
  await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
  await page.locator('#brinco').fill(brinco);
  await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
  await page.getByRole('button', { name: 'Salvar Animal' }).click();
  await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });
  await aguardarAnimalNoBanco(page, brinco);

  // O histórico reprodutivo offline (12 meses) precisa estar baixado antes de perder a conexão.
  await expect(page.getByText('Dados offline atualizados')).toBeVisible({ timeout: 180000 });

  // Reproduz o campo sem sinal: o app continua aberto, mas o Supabase não responde.
  await page.route(/zipoizwadfyatilohcon\.supabase\.co/, (route) => route.abort());

  await page.goto('/reproducao');
  await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
  await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
  await page.locator('#iatf_matriz').fill(brincoSemEspacos(brinco));
  await page.locator('#iatf_d10').fill(hoje);
  await page.locator('button[title="Digitar código de sêmen ou touro manualmente"]').click();
  await page.locator('#iatf_touro').fill('Touro E2E');
  await page.getByRole('button', { name: 'Salvar Lançamento' }).click();
  await expect(
    page.getByText(/Protocolo IATF cadastrado com sucesso!|protocolo\(s\) IATF lançado\(s\) com sucesso!/),
  ).toBeVisible({ timeout: 60000 });

  // O lançamento aparece na lista mesmo sem conexão (aguardando envio).
  await expect(page.getByRole('row', { name: brincoRegex(brinco) })).toBeVisible({ timeout: 60000 });

  // A conexão volta: a fila do app envia o lançamento para o banco.
  await page.unroute(/zipoizwadfyatilohcon\.supabase\.co/);
  await aguardarEventoReprodutivoNoBanco(page, brinco);

  await removerEventoEMatriz(page, brinco);
});
