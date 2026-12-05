import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  brincoRegex,
  brincoSemEspacos,
  cadastrarMatrizComIatf,
  removerEventoEMatriz,
} from './fixtures/reproducao';

const todayInput = (): string => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

test('mostrar IATF e Monta Natural na ficha com o Supabase indisponível', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const brinco = `E2E OFF HIST ${Date.now()}`;
  const supabaseRoute = /zipoizwadfyatilohcon\.supabase\.co/;
  await cadastrarMatrizComIatf(page, brinco, 'PO');

  try {
    await expect(page.getByText('Dados offline atualizados')).toBeVisible({ timeout: 180_000 });

    // A IATF foi lançada online antes da confirmação do cache offline; incluir outro evento
    // online depois dessa confirmação também exercita a atualização incremental do cache.
    await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
    await page.getByRole('button', { name: 'Monta Natural' }).click();
    // Identifica a matriz pelo brinco antes de salvar (mesma UX do lançamento de IATF).
    await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
    await page.locator('#monta_matriz').fill(brincoSemEspacos(brinco));
    await expect(page.getByText(/Matriz identificada no rebanho/)).toBeVisible();
    await page.locator('#monta_data').fill(todayInput());
    await page.locator('#monta_touro').fill('Touro MN Offline');
    await page.getByRole('button', { name: 'Salvar Lançamento' }).click();
    // Lê o texto do toast para revelar a mensagem real caso a gravação falhe.
    const toast = page.locator('div.fixed.top-5 p').first();
    await expect(toast).toBeVisible({ timeout: 45_000 });
    await expect(toast).toContainText('Monta Natural lançado(s) com sucesso!');

    await page.route(supabaseRoute, (route) => route.abort());
    await page.goto('/animais');
    await page.locator('#search-animais').fill(brinco);
    const linhaAnimal = page.getByRole('row', { name: brincoRegex(brinco) });
    await expect(linhaAnimal).toBeVisible({ timeout: 45_000 });
    await linhaAnimal.click();

    const resumo = page.getByText('Tipo de Reprodução', { exact: true }).locator('..');
    await expect(resumo.getByText('IATF', { exact: true })).toBeVisible();
    await expect(resumo.getByText('Monta Natural', { exact: true })).toBeVisible();

    const historico = page.getByRole('region', { name: 'Histórico Reprodutivo' });
    await expect(historico.getByText('IATF', { exact: true })).toBeVisible();
    await expect(historico.getByText('Monta Natural', { exact: true })).toBeVisible();
    await expect(historico.getByText('Touro E2E', { exact: true })).toBeVisible();
    await expect(historico.getByText('Touro MN Offline', { exact: true })).toBeVisible();
    await expect(historico.getByText(new Date().toLocaleDateString('pt-BR'), { exact: true })).toHaveCount(2);
  } finally {
    await page.unroute(supabaseRoute);
    await removerEventoEMatriz(page, brinco);
  }
});
