import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import {
  CATEGORIA_LABELS,
  brincoSemEspacos,
  removerEventoEMatriz,
  selecionarNoSelect,
} from './fixtures/reproducao';

/** Data local no formato aceito por inputs do tipo date. */
const toDateInput = (data: Date): string => (
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
);

/**
 * O cliente pediu um alerta quando faltar 15 dias para a matriz parir, conforme a previsão
 * do sistema (calculada no lançamento da IATF). Aqui a inseminação é lançada 290 dias atrás
 * para a previsão cair em ~10 dias e o alerta aparecer no painel.
 */
test('alertar parto previsto para os próximos 15 dias', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const brinco = `E2E PARTO ${Date.now()}`;
  const dataInseminacao = new Date();
  dataInseminacao.setDate(dataInseminacao.getDate() - 290);

  await page.goto('/animais');
  await page.getByRole('button', { name: 'Cadastrar Animal' }).click();
  await page.locator('#brinco').fill(brinco);
  await selecionarNoSelect(page, 'categoria', CATEGORIA_LABELS.PO);
  await page.getByRole('button', { name: 'Salvar Animal' }).click();
  await expect(page.getByText(`Animal ${brinco} cadastrado com sucesso!`)).toBeVisible({ timeout: 45000 });

  await page.goto('/reproducao');
  await page.getByRole('button', { name: 'Novo Registro Reprodutivo' }).click();
  await page.getByRole('button', { name: 'Digitar Manualmente' }).click();
  await page.locator('#iatf_matriz').fill(brincoSemEspacos(brinco));
  await page.locator('#iatf_d10').fill(toDateInput(dataInseminacao));
  await page.locator('#iatf_dias_previsao').fill('300');
  await page.locator('button[title="Digitar código de sêmen ou touro manualmente"]').click();
  await page.locator('#iatf_touro').fill('Touro E2E');
  await page.getByRole('button', { name: 'Salvar Lançamento' }).click();
  await expect(
    page.getByText(/Protocolo IATF cadastrado com sucesso!|protocolo\(s\) IATF lançado\(s\) com sucesso!/),
  ).toBeVisible({ timeout: 45000 });

  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Alertas de Parto' })).toBeVisible({ timeout: 45000 });
  const alertaParto = page.getByTestId('dashboard-alerta-parto');
  await expect(alertaParto.getByText(`Brinco #${brinco}`)).toBeVisible({ timeout: 45000 });
  await expect(alertaParto.getByText('Faltam 10 dia(s)').first()).toBeVisible();

  await removerEventoEMatriz(page, brinco);
});
