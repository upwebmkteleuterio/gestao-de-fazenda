export interface InsumoCategoriaOption {
  label: string;
  value: string;
}

/**
 * Categorias que já existem no sistema. Não podem ser removidas — servem de base para o
 * Select do cadastro de insumos e para os filtros. Categorias extras são cadastradas pela
 * fazenda na tela de Insumos (tabela public.insumo_categorias).
 */
export const CATEGORIAS_INSUMO_PADRAO: readonly InsumoCategoriaOption[] = [
  { label: 'Medicamento / Vacina', value: 'medicamento' },
  { label: 'Suplemento / Sal Mineral', value: 'suplemento' },
  { label: 'Ração / Concentrado', value: 'racao' },
  { label: 'Defensivo / Herbicida', value: 'defensivo' },
  { label: 'Outros', value: 'outros' },
];
