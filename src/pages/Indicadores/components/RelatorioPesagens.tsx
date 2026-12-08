import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, FileText, Loader2, Printer, Scale, Search, X } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { ErrorState } from '@/components/ErrorState';
import { FarmNameText } from '@/components/FarmNameText';
import { useLotes } from '@/hooks/useLotes';
import { zootecnicoService } from '@/services/zootecnicoService';
import { exportarElementoParaPDF } from '@/utils/pdfExport';
import { matchesSearchTerm } from '@/utils/searchText';
import {
  buildPesagemRows,
  formatarData,
  formatarGmd,
  formatarPeso,
  GmdBase,
  PesagemReportRow,
} from '../utils/pesagensReportUtils';

const MAX_ANIMAIS_VISIVEIS = 50;
const RELATORIO_ID = 'relatorio-pesagens-conteudo';

export const RelatorioPesagens: React.FC = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['relatorio-pesagens-dados'],
    queryFn: () => zootecnicoService.getAllData(),
  });
  const { lotes } = useLotes();

  const [modo, setModo] = useState<'animais' | 'lotes'>('animais');
  const [busca, setBusca] = useState('');
  const [animaisSelecionados, setAnimaisSelecionados] = useState<string[]>([]);
  const [lotesSelecionados, setLotesSelecionados] = useState<string[]>([]);
  const [gmdBase, setGmdBase] = useState<GmdBase>('periodo');
  const [linhas, setLinhas] = useState<PesagemReportRow[] | null>(null);
  const [gerando, setGerando] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [gerandoPdf, setGerandoPdf] = useState(false);

  const animais = data?.animais ?? [];
  const pesagens = data?.pesagens ?? [];

  const animaisEncontrados = useMemo(() => {
    const termo = busca.trim();
    const idsComPesagem = new Set(pesagens.map((pesagem) => pesagem.animal_id));
    const lista = animais.filter((animal) => (
      idsComPesagem.has(animal.id) && (!termo || matchesSearchTerm(animal.brinco, termo))
    ));
    return [...lista].sort((a, b) => a.brinco.localeCompare(b.brinco, 'pt-BR', { numeric: true }));
  }, [animais, busca, pesagens]);

  const idsPorLote = useMemo(() => {
    const mapa = new Map<string, string[]>();
    lotes.forEach((lote) => mapa.set(lote.id, lote.animais_ids ?? []));
    return mapa;
  }, [lotes]);

  const idsSelecionados = useMemo(() => {
    if (modo === 'animais') return animaisSelecionados;
    return Array.from(new Set(lotesSelecionados.flatMap((id) => idsPorLote.get(id) ?? [])));
  }, [modo, animaisSelecionados, lotesSelecionados, idsPorLote]);

  const totalComPesagem = useMemo(() => {
    if (!linhas) return 0;
    return linhas.length;
  }, [linhas]);

  const addAnimal = (id: string) => {
    setLinhas(null);
    setAnimaisSelecionados((atual) => (atual.includes(id) ? atual : [...atual, id]));
  };

  const toggleLote = (id: string) => {
    setLinhas(null);
    setLotesSelecionados((atual) => (atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]));
  };

  const gerarRelatorio = () => {
    setGerando(true);
    try {
      setLinhas(buildPesagemRows(animais, pesagens, idsSelecionados, gmdBase));
    } finally {
      setGerando(false);
    }
  };

  const alterarGmdBase = (base: GmdBase) => {
    setGmdBase(base);
    if (linhas !== null) setLinhas(buildPesagemRows(animais, pesagens, idsSelecionados, base));
  };

  const handlePrint = () => {
    document.body.classList.add('printing-relatorio');
    window.focus();
    setTimeout(() => window.print(), 100);
  };

  useEffect(() => {
    const afterPrint = () => document.body.classList.remove('printing-relatorio');
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('afterprint', afterPrint);
      document.body.classList.remove('printing-relatorio');
    };
  }, []);

  const handlePdf = async () => {
    setGerandoPdf(true);
    const ok = await exportarElementoParaPDF(
      RELATORIO_ID,
      `relatorio-pesagens-farmnexus-${new Date().toISOString().split('T')[0]}.pdf`,
    );
    if (!ok) window.alert('Não foi possível gerar o PDF deste relatório. Reduza o volume de dados e tente novamente.');
    setGerandoPdf(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 bg-gray-100 dark:bg-gray-800 rounded-2xl" />
        <div className="h-64 bg-gray-100 dark:bg-gray-800 rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return <ErrorState title="Erro ao carregar as pesagens" message="Não foi possível carregar os dados de pesagem." onRetry={() => void refetch()} />;
  }

  const animaisVisiveis = animaisEncontrados.slice(0, MAX_ANIMAIS_VISIVEIS);
  const animaisSelecionadosVisiveis = animaisSelecionados.flatMap((id) => {
    const animal = animais.find((item) => item.id === id);
    return animal ? [animal] : [];
  });
  const animaisBuscaAdicionaveis = animaisVisiveis.filter((animal) => !animaisSelecionados.includes(animal.id));

  return (
    <div className="space-y-6">
      <Card
        title="Relatório de Pesagens"
        subtitle="Escolha os animais individualmente ou por lote criado. O relatório mostra as três últimas pesagens; escolha se o GMD considera as duas últimas ou o período entre a mais antiga e a mais recente exibidas."
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setModo('animais'); setLinhas(null); }}
                className={`px-4 py-2 rounded-lg ${modo === 'animais' ? 'bg-white dark:bg-gray-700 text-emerald-700 shadow-sm' : 'text-gray-600 dark:text-gray-300'}`}
              >
                Animais individuais
              </button>
              <button
                type="button"
                onClick={() => { setModo('lotes'); setLinhas(null); }}
                className={`px-4 py-2 rounded-lg ${modo === 'lotes' ? 'bg-white dark:bg-gray-700 text-emerald-700 shadow-sm' : 'text-gray-600 dark:text-gray-300'}`}
              >
                Por lote
              </button>
            </div>
            <Badge variant="info">{idsSelecionados.length} animal(is) selecionado(s)</Badge>
          </div>

          {modo === 'animais' ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <Input
                    noMargin
                    id="busca-animal-pesagem"
                    placeholder="Buscar animal pelo brinco..."
                    value={busca}
                    onChange={(event) => setBusca(event.target.value)}
                    icon={Search}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setLinhas(null);
                      setAnimaisSelecionados((atual) => Array.from(new Set([...atual, ...animaisEncontrados.map((animal) => animal.id)])));
                    }}
                    disabled={animaisEncontrados.length === 0}
                  >
                    Selecionar todos ({animaisEncontrados.length})
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => { setLinhas(null); setAnimaisSelecionados([]); }}>
                    Limpar
                  </Button>
                </div>
              </div>

              <div data-testid="relatorio-animais-selecionados" className="max-h-72 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-2 space-y-1">
                {animaisSelecionadosVisiveis.length === 0 ? (
                  <p className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">Nenhum animal selecionado ainda. Use a busca para adicionar.</p>
                ) : (
                  animaisSelecionadosVisiveis.map((animal) => (
                    <div key={animal.id} className="flex items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-bold">Brinco #{animal.brinco}</span>
                        <span className="truncate text-gray-500 dark:text-gray-400">{animal.raca || 'Nelore'}</span>
                        <Badge variant="neutral">{animal.categoria}</Badge>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remover brinco ${animal.brinco}`}
                        onClick={() => {
                          setLinhas(null);
                          setAnimaisSelecionados((atual) => atual.filter((id) => id !== animal.id));
                        }}
                        className="rounded-full p-1 text-gray-500 hover:bg-emerald-100 hover:text-red-600 dark:text-gray-400 dark:hover:bg-emerald-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div data-testid="relatorio-animais-busca" className="max-h-72 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white p-2 space-y-1 dark:border-gray-800 dark:bg-gray-900">
                {animaisBuscaAdicionaveis.length === 0 ? (
                  <p className="p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    {busca.trim()
                      ? 'Nenhum animal com pesagens encontrado para adicionar.'
                      : 'Nenhum animal com pesagens registradas para adicionar.'}
                  </p>
                ) : (
                  animaisBuscaAdicionaveis.map((animal) => (
                    <button
                      key={animal.id}
                      type="button"
                      onClick={() => addAnimal(animal.id)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-transparent bg-gray-50/50 p-2.5 text-left text-xs font-medium text-gray-700 hover:bg-gray-100 dark:bg-gray-800/40 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-bold">Brinco #{animal.brinco}</span>
                        <span className="truncate text-gray-500 dark:text-gray-400">{animal.raca || 'Nelore'}</span>
                      </span>
                      <Badge variant="neutral">{animal.categoria}</Badge>
                    </button>
                  ))
                )}
              </div>
              {animaisEncontrados.length > MAX_ANIMAIS_VISIVEIS && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Mostrando {MAX_ANIMAIS_VISIVEIS} de {animaisEncontrados.length} animais. Refine a busca para ver os demais
                  (ou use "Selecionar todos" para incluir todos os encontrados).
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {lotes.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum lote cadastrado ainda.</p>
              ) : (
                <div className="max-h-72 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-2 space-y-1">
                  {lotes.map((lote) => {
                    const marcado = lotesSelecionados.includes(lote.id);
                    return (
                      <label
                        key={lote.id}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-lg cursor-pointer text-xs font-medium border ${
                          marcado
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                            : 'bg-gray-50/50 dark:bg-gray-800/40 border-transparent hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={marcado}
                            onChange={() => toggleLote(lote.id)}
                            className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                          />
                          <span className="font-bold truncate">{lote.nome}</span>
                        </span>
                        <Badge variant="neutral">{(lote.animais_ids ?? []).length} animais</Badge>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Cálculo do GMD</span>
              <div className="flex items-center bg-gray-100 dark:bg-gray-800 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => alterarGmdBase('ultimas2')}
                  aria-pressed={gmdBase === 'ultimas2'}
                  className={`px-4 py-2 rounded-lg ${gmdBase === 'ultimas2' ? 'bg-white dark:bg-gray-700 text-emerald-700 shadow-sm' : 'text-gray-600 dark:text-gray-300'}`}
                >
                  2 últimas pesagens
                </button>
                <button
                  type="button"
                  onClick={() => alterarGmdBase('periodo')}
                  aria-pressed={gmdBase === 'periodo'}
                  className={`px-4 py-2 rounded-lg ${gmdBase === 'periodo' ? 'bg-white dark:bg-gray-700 text-emerald-700 shadow-sm' : 'text-gray-600 dark:text-gray-300'}`}
                >
                  Período (3 últimas)
                </button>
              </div>
            </div>
            <Button
              variant="primary"
              icon={Scale}
              onClick={gerarRelatorio}
              loading={gerando}
              disabled={idsSelecionados.length === 0}
            >
              Gerar Relatório
            </Button>
            {idsSelecionados.length === 0 && (
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Selecione ao menos um animal ou um lote para gerar o relatório.
              </span>
            )}
          </div>
        </div>
      </Card>

      {linhas && (
        <Card
          title={`Pesagens por animal (${totalComPesagem})`}
          subtitle={`Três últimas pesagens de cada animal; GMD: ${gmdBase === 'ultimas2' ? '2 últimas pesagens' : 'período (3 últimas)'}.`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" icon={Printer} onClick={() => setModalOpen(true)}>
                Visualizar / Imprimir
              </Button>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-gray-200 dark:border-gray-700">
                  <th className="py-2">Brinco</th>
                  <th className="py-2">Cat.</th>
                  <th className="py-2">Pesagem 1</th>
                  <th className="py-2">Pesagem 2</th>
                  <th className="py-2">Pesagem 3</th>
                  <th className="py-2 text-right">Intervalo</th>
                  <th className="py-2 text-right">GMD</th>
                </tr>
              </thead>
              <tbody>
                {linhas.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-gray-500 dark:text-gray-400">
                      Nenhum animal selecionado possui pesagens registradas.
                    </td>
                  </tr>
                ) : (
                  linhas.map((linha) => (
                    <tr key={linha.animalId} className="border-b border-gray-100 dark:border-gray-800">
                      <td className="py-2 font-mono font-bold">{linha.brinco}</td>
                      <td className="py-2">{linha.categoria}</td>
                      {([0, 1, 2] as const).map((indice) => {
                        const pesagem = linha.pesagens[indice];
                        return (
                          <td key={indice} className="py-2">
                            {pesagem
                              ? `${formatarData(pesagem.data_pesagem)} • ${formatarPeso(pesagem.peso_kg)}`
                              : '-'}
                          </td>
                        );
                      })}
                      <td className="py-2 text-right">{linha.dias === undefined ? '-' : `${linha.dias} dias`}</td>
                      <td className="py-2 text-right font-semibold">
                        {linha.gmd === undefined ? '-' : formatarGmd(linha.gmd)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {modalOpen && linhas && createPortal(
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-gray-900/60 flex items-center justify-center p-2 sm:p-4 print:p-0 print:static print:bg-transparent">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden print:max-h-none print:w-full">
            <div className="px-6 py-4 bg-gray-50 border-b flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-600" />
                <div>
                  <b>Relatório de Pesagens</b>
                  <span className="ml-2 text-xs text-gray-500">{linhas.length} animais</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" icon={gerandoPdf ? Loader2 : FileText} disabled={gerandoPdf} onClick={handlePdf}>
                  {gerandoPdf ? 'Gerando PDF...' : 'Baixar PDF'}
                </Button>
                <Button variant="primary" icon={Printer} onClick={handlePrint}>Imprimir</Button>
                <button type="button" onClick={() => setModalOpen(false)} aria-label="Fechar relatório de pesagens" className="p-2 text-gray-400">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div id={RELATORIO_ID} className="flex-1 overflow-y-auto p-6 sm:p-10 bg-white text-gray-900 print:overflow-visible print:p-0">
              <div className="border-b-2 border-gray-800 pb-4 mb-6 flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-emerald-700 flex items-center justify-center text-white">
                    <Scale className="w-7 h-7" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-black uppercase"><FarmNameText /></h1>
                    <p className="text-xs text-gray-600">Três últimas pesagens por animal.</p>
                    <p className="text-xs text-gray-600">GMD: {gmdBase === 'ultimas2' ? '2 últimas pesagens' : 'período (3 últimas)'}.</p>
                  </div>
                </div>
                <div className="text-right text-xs text-gray-600">
                  <b>PESAGENS POR ANIMAL</b>
                  <p>Emissão: {new Date().toLocaleDateString('pt-BR')}</p>
                </div>
              </div>

              <table className="w-full text-xs border">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 text-left">Brinco</th>
                    <th className="p-2 text-left">Cat.</th>
                    <th className="p-2 text-left">Pesagem 1</th>
                    <th className="p-2 text-left">Pesagem 2</th>
                    <th className="p-2 text-left">Pesagem 3</th>
                    <th className="p-2 text-right">Intervalo (dias)</th>
                    <th className="p-2 text-right">GMD</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((linha) => (
                    <tr key={linha.animalId} className="border-t">
                      <td className="p-2 font-mono">{linha.brinco}</td>
                      <td className="p-2">{linha.categoria}</td>
                      {([0, 1, 2] as const).map((indice) => {
                        const pesagem = linha.pesagens[indice];
                        return (
                          <td key={indice} className="p-2">
                            {pesagem
                              ? `${formatarData(pesagem.data_pesagem)} • ${formatarPeso(pesagem.peso_kg)}`
                              : '-'}
                          </td>
                        );
                      })}
                      <td className="p-2 text-right">{linha.dias === undefined ? '-' : linha.dias}</td>
                      <td className="p-2 text-right">{formatarGmd(linha.gmd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
