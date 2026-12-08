import { Animal, Pesagem } from '@/types/database';

export type GmdBase = 'periodo' | 'ultimas2';

export type PesagemReportRow = {
  animalId: string;
  brinco: string;
  categoria: string;
  /** Até três pesagens mais recentes, da mais antiga para a mais recente. */
  pesagens: Pesagem[];
  /** Ganho médio diário conforme a base de cálculo selecionada (kg/dia). */
  gmd?: number;
  /** Dias entre as pesagens usadas na base de cálculo selecionada. */
  dias?: number;
};

const toTimestamp = (data: string): number => new Date(`${data}T00:00:00`).getTime();

const ordenarPorData = (a: Pesagem, b: Pesagem): number => {
  const diff = toTimestamp(b.data_pesagem) - toTimestamp(a.data_pesagem);
  return diff !== 0 ? diff : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
};

/**
 * Monta o relatório de pesagens: para cada animal selecionado, até as TRÊS últimas pesagens
 * (com as datas), da mais antiga para a mais recente, e o GMD conforme a base selecionada.
 * Animais sem nenhuma pesagem ficam de fora.
 */
export const buildPesagemRows = (
  animais: Animal[],
  pesagens: Pesagem[],
  animalIds: readonly string[],
  gmdBase: GmdBase = 'periodo',
): PesagemReportRow[] => {
  const porAnimal = new Map<string, Pesagem[]>();
  pesagens.forEach((pesagem) => {
    const atual = porAnimal.get(pesagem.animal_id) ?? [];
    atual.push(pesagem);
    porAnimal.set(pesagem.animal_id, atual);
  });

  const idsUnicos = Array.from(new Set(animalIds));
  return idsUnicos
    .map((id) => animais.find((animal) => animal.id === id))
    .filter((animal): animal is Animal => Boolean(animal))
    .map((animal) => {
      const pesagensExibidas = [...(porAnimal.get(animal.id) ?? [])]
        .sort(ordenarPorData)
        .slice(0, 3)
        .reverse();
      const pesagemInicial = gmdBase === 'ultimas2'
        ? pesagensExibidas[pesagensExibidas.length - 2]
        : pesagensExibidas[0];
      const pesagemFinal = pesagensExibidas[pesagensExibidas.length - 1];
      const intervaloDias = pesagemInicial && pesagemFinal
        ? Math.round((toTimestamp(pesagemFinal.data_pesagem) - toTimestamp(pesagemInicial.data_pesagem)) / 86400000)
        : undefined;
      const dias = intervaloDias !== undefined && intervaloDias > 0 ? intervaloDias : undefined;
      const gmd = pesagemInicial && pesagemFinal && dias !== undefined
        ? Number(((pesagemFinal.peso_kg - pesagemInicial.peso_kg) / dias).toFixed(2))
        : undefined;
      return {
        animalId: animal.id,
        brinco: animal.brinco,
        categoria: animal.categoria,
        pesagens: pesagensExibidas,
        gmd,
        dias,
      };
    })
    .filter((linha) => linha.pesagens.length > 0)
    .sort((a, b) => a.brinco.localeCompare(b.brinco, 'pt-BR', { numeric: true }));
};

export const formatarPeso = (peso?: number): string => (
  peso === undefined ? '-' : `${peso.toLocaleString('pt-BR')} kg`
);

export const formatarGmd = (gmd?: number): string => (
  gmd === undefined ? '-' : `${gmd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg/dia`
);

export const formatarData = (data?: string): string => (
  data ? new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR') : '-'
);
