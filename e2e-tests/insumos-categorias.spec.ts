import { test, expect } from '@playwright/test';
import { signIn } from './fixtures/test-user';
import { selecionarNoSelect } from './fixtures/reproducao';

/**
 * O cliente pediu "mais categorias nos tipos de insumos". A tela de Insumos tem um botão
 * "Categorias" que cadastra novas categorias (tabela public.insumo_categorias) e o cadastro
 * de insumo passa a oferecê-las no Select de categoria.
 */
test('cadastrar uma nova categoria de insumo e usá-la no cadastro', async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);

  const categoria = `E2E CAT ${Date.now()}`;

  const abrirCategorias = async () => {
    // O filtro da lista também é um botão cujo nome contém "Categorias", por isso o exact.
    await page.getByRole('button', { name: 'Categorias', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Categorias de Insumos' })).toBeVisible();
  };

  await page.goto('/insumos');
  await abrirCategorias();

  const conteudoCategorias = page.getByTestId('categorias-insumos-conteudo');
  await page.locator('#input-nova-categoria-insumo').fill(categoria);
  await page.getByRole('button', { name: 'Adicionar' }).click();
  await expect(conteudoCategorias.getByText(categoria, { exact: true })).toBeVisible({ timeout: 45000 });

  // A categoria nova precisa aparecer no Select do cadastro de insumo.
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Cadastrar Insumo' }).click();
  await selecionarNoSelect(page, 'cad_categoria', categoria);
  await expect(page.locator('#cad_categoria')).toContainText(categoria);
  await page.getByRole('button', { name: 'Cancelar' }).click();

  // Limpeza: a categoria é global (não pertence ao usuário do teste), então removemos aqui.
  await abrirCategorias();
  await page.getByRole('button', { name: `Remover categoria ${categoria}` }).click();
  await expect(conteudoCategorias.getByText(categoria, { exact: true })).toHaveCount(0, { timeout: 45000 });
});
