import { Animal, Pesagem } from '@/types/database';

export type PesagemReportRow = {
  animalId: string;
  brinco: string;
  categoria: string;
  /** Pesagem mais recente do animal. */
  ultima?: Pesagem;
  /** Pesagem imediatamente anterior à mais recente. */
  penultima?: Pesagem;
  /** Ganho médio diário entre as duas últimas pesagens (kg/dia). */
  gmd?: number;
  /** Dias entre as duas últimas pesagens. */
  dias?: number;
};

const toTimestamp = (data: string): number => new Date(`${data}T00:00:00`).getTime();

const ordenarPorData = (a: Pesagem, b: Pesagem): number => {
  const diff = toTimestamp(b.data_pesagem) - toTimestamp(a.data_pesagem);
  return diff !== 0 ? diff : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
};

/**
 * Monta o relatório de pesagens: para cada animal selecionado, as DUAS últimas pesagens
 * (com as datas) e o GMD entre elas. Animais sem nenhuma pesagem ficam de fora.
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
      const lista = [...(porAnimal.get(animal.id) ?? [])].sort(ordenarPorData);
      const [ultima, penultima] = lista;
      const dias = ultima && penultima
        ? Math.round((toTimestamp(ultima.data_pesagem) - toTimestamp(penultima.data_pesagem)) / 86400000)
        : undefined;
      const gmd = ultima && penultima && dias !== undefined && dias > 0
        ? Number(((ultima.peso_kg - penultima.peso_kg) / dias).toFixed(2))
        : undefined;
      return {
        animalId: animal.id,
        brinco: animal.brinco,
        categoria: animal.categoria,
        ultima,
        penultima,
        gmd,
        dias,
      };
    })
    .filter((linha) => Boolean(linha.ultima))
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
