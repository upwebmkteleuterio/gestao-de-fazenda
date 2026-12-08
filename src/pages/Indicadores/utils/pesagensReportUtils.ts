import { Animal, Pesagem } from '@/types/database';

export type PesagemReportRow = {
  animalId: string;
  brinco: string;
  categoria: string;
  /** Até três pesagens mais recentes, da mais antiga para a mais recente. */
  pesagens: Pesagem[];
  /** Ganho médio diário entre a pesagem mais antiga e a mais recente exibidas (kg/dia). */
  gmd?: number;
  /** Dias entre a pesagem mais antiga e a mais recente exibidas. */
  dias?: number;
};

const toTimestamp = (data: string): number => new Date(`${data}T00:00:00`).getTime();

const ordenarPorData = (a: Pesagem, b: Pesagem): number => {
  const diff = toTimestamp(b.data_pesagem) - toTimestamp(a.data_pesagem);
  return diff !== 0 ? diff : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
};

/**
 * Monta o relatório de pesagens: para cada animal selecionado, até as TRÊS últimas pesagens
 * (com as datas), da mais antiga para a mais recente, e o GMD entre as exibidas.
 * Animais sem nenhuma pesagem ficam de fora.
 */
export const buildPesagemRows = (
  animais: Animal[],
  pesagens: Pesagem[],
  animalIds: readonly string[],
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
      const maisAntiga = pesagensExibidas[0];
      const maisRecente = pesagensExibidas[pesagensExibidas.length - 1];
      const dias = maisAntiga && maisRecente
        ? Math.round((toTimestamp(maisRecente.data_pesagem) - toTimestamp(maisAntiga.data_pesagem)) / 86400000)
        : undefined;
      const gmd = maisAntiga && maisRecente && dias !== undefined && dias > 0
        ? Number(((maisRecente.peso_kg - maisAntiga.peso_kg) / dias).toFixed(2))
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
