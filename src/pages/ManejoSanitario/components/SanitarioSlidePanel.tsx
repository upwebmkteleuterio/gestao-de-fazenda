import React, { useState, useEffect } from 'react';
import { SlidePanel } from '../../../components/SlidePanel';
import { Input } from '../../../components/Input';
import { Select } from '../../../components/Select';
import { Button } from '../../../components/Button';
import { Badge } from '../../../components/Badge';
import { Tabs } from '../../../components/Tabs';
import { 
  HeartHandshake, Edit, Trash2, Calendar, FileText, Activity, Layers, ArrowRight, Save, Plus, ChevronRight, ShieldCheck, Users, Bell,
  ShieldAlert, Syringe, Pill, TestTube, Search, Check, X, Clock, HelpCircle, AlertTriangle, List, PenLine
} from 'lucide-react';
import { Animal, Insumo, ManejoSanitario } from '../../../types/database';

type SanitarioFormData = {
  nome_lote: string;
  tipo_manejo: string;
  data_manejo: string;
  responsavel_tecnico: string;
  status: 'andamento' | 'concluido';
  observacoes: string;
  medicamentos: ManejoSanitario['medicamentos'];
  animais_ids: string[];
  criar_lembrete: boolean;
  data_lembrete: string;
};

type SanitarioSlidePanelProps = {
  slideOpen: boolean;
  setSlideOpen: (open: boolean) => void;
  slideMode: 'create' | 'edit' | 'view';
  setSlideMode: React.Dispatch<React.SetStateAction<'create' | 'edit' | 'view'>>;
  selectedManejo: ManejoSanitario | null;
  formData: SanitarioFormData;
  setFormData: React.Dispatch<React.SetStateAction<SanitarioFormData>>;
  isSaving: boolean;
  isMutating: boolean;
  handleSave: (event?: React.FormEvent) => Promise<void>;
  isOffline: boolean;
  setGroupModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setItemToDelete: React.Dispatch<React.SetStateAction<ManejoSanitario | null>>;
  setModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  currentMedInsumoId: string;
  setCurrentMedInsumoId: React.Dispatch<React.SetStateAction<string>>;
  currentMedDose: string;
  setCurrentMedDose: React.Dispatch<React.SetStateAction<string>>;
  currentMedQtd: number;
  setCurrentMedQtd: React.Dispatch<React.SetStateAction<number>>;
  insumos: Insumo[];
  handleAddMedicamento: () => void;
  handleRemoveMedicamento: (index: number) => void;
  animais: Animal[];
};

const STANDARD_TIPOS_MANEJO = [
  'Vacinação',
  'Vermifugação',
  'Tratamento',
  'Exames',
  'Castração',
  'Descorna',
  'Casqueamento',
  'Cura de Umbigo',
  'Brincagem / Identificação',
  'Pesagem Sanitária',
  'Banho Carrapaticida',
  'Suplementação Vitamínica / ADE',
  'Outro',
];

export const SanitarioSlidePanel: React.FC<SanitarioSlidePanelProps> = ({
  slideOpen, setSlideOpen, slideMode, setSlideMode, selectedManejo,
  formData, setFormData, isSaving, isMutating, handleSave, isOffline, setGroupModalOpen,
  setItemToDelete, setModalOpen,
  currentMedInsumoId, setCurrentMedInsumoId,
  currentMedDose, setCurrentMedDose,
  currentMedQtd, setCurrentMedQtd, insumos, handleAddMedicamento, handleRemoveMedicamento, animais,
}) => {
  const [modoManualTipo, setModoManualTipo] = useState(() => {
    return Boolean(formData?.tipo_manejo && !STANDARD_TIPOS_MANEJO.includes(formData.tipo_manejo));
  });

  useEffect(() => {
    if (formData?.tipo_manejo && !STANDARD_TIPOS_MANEJO.includes(formData.tipo_manejo)) {
      setModoManualTipo(true);
    }
  }, [formData?.tipo_manejo]);

  const animaisVinculados = animais.filter((a) => formData.animais_ids.includes(a.id));

  return (
  <>
    <SlidePanel
        isOpen={slideOpen}
        onClose={() => { if (!isMutating) setSlideOpen(false); }}
        title={slideMode === 'create' ? 'Novo Manejo Sanitário' : slideMode === 'edit' ? 'Editar Manejo Sanitário' : 'Detalhes do Manejo Sanitário'}
        subtitle="Registrar aplicação de vacinas, vermífugos e tratamentos em lote."
        width="lg"
        actions={
          <div className="flex items-center justify-between w-full">
            {slideMode === 'view' ? (
              <div />
            ) : slideMode === 'edit' && selectedManejo && !isOffline ? (
              <Button
                variant="ghost"
                onClick={() => {
                  setItemToDelete(selectedManejo);
                  setModalOpen(true);
                }}
                className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 min-h-[44px]"
                disabled={isMutating}
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Excluir Manejo
              </Button>
            ) : <div />}

            <div className="flex space-x-3">
              {slideMode === 'view' ? (
                !isOffline ? (
                  <Button variant="primary" icon={Edit} onClick={() => setSlideMode('edit')}>
                    Editar Registro
                  </Button>
                ) : <div />
              ) : (
                <>
                  <Button variant="ghost" onClick={() => setSlideOpen(false)} disabled={isMutating} className="min-h-[44px]">
                    Cancelar
                  </Button>
                  <Button variant="primary" onClick={handleSave} loading={isSaving} disabled={isMutating || (isOffline && slideMode !== 'create')} className="min-h-[44px]">
                    {isSaving ? 'Salvando...' : 'Salvar Manejo'}
                  </Button>
                </>
              )}
            </div>
          </div>
        }
      >
        <fieldset disabled={slideMode === 'view' || isMutating || (isOffline && slideMode !== 'create')} className="space-y-6 border-0 p-0 m-0 min-w-0">
          {/* SESSÃO 1: INFORMAÇÕES */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900 space-y-4 shadow-sm">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Sessão 1: Informações do Manejo
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Data do Manejo *"
                id="data_manejo_input"
                type="date"
                value={formData.data_manejo}
                onChange={(e) => setFormData({ ...formData, data_manejo: e.target.value })}
                required
              />

              <Input
                label="Nome do Manejo / Lote *"
                id="nome_lote_input"
                value={formData.nome_lote}
                onChange={(e) => setFormData({ ...formData, nome_lote: e.target.value })}
                placeholder="Ex: Vacinação Aftosa Lote 01"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="tipo_manejo_select" className="block text-sm font-semibold text-gray-900 dark:text-gray-100">
                    Tipo de Manejo *
                  </label>
                  <div className="flex items-center space-x-1 text-xs bg-gray-100 dark:bg-gray-800 p-0.5 rounded-lg border border-gray-200 dark:border-gray-700">
                    <button
                      type="button"
                      onClick={() => {
                        setModoManualTipo(false);
                        if (!STANDARD_TIPOS_MANEJO.includes(formData.tipo_manejo)) {
                          setFormData({ ...formData, tipo_manejo: 'Vacinação' });
                        }
                      }}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all flex items-center space-x-1 cursor-pointer ${
                        !modoManualTipo
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      <span>Lista</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoManualTipo(true)}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-all flex items-center space-x-1 cursor-pointer ${
                        modoManualTipo
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                      }`}
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Manual</span>
                    </button>
                  </div>
                </div>

                {!modoManualTipo ? (
                  <Select
                    id="tipo_manejo_select"
                    value={STANDARD_TIPOS_MANEJO.includes(formData.tipo_manejo) ? formData.tipo_manejo : STANDARD_TIPOS_MANEJO[0]}
                    onChange={(e) => setFormData({ ...formData, tipo_manejo: e.target.value })}
                    options={STANDARD_TIPOS_MANEJO.map((tipo) => ({ label: tipo, value: tipo }))}
                    noMargin
                  />
                ) : (
                  <Input
                    id="tipo_manejo_select"
                    type="text"
                    list="lista-sugestoes-tipo-manejo"
                    placeholder="Ex: Castração, Casqueamento..."
                    value={formData.tipo_manejo || ''}
                    onChange={(e) => setFormData({ ...formData, tipo_manejo: e.target.value })}
                    required
                    noMargin
                  />
                )}
                {modoManualTipo && (
                  <datalist id="lista-sugestoes-tipo-manejo">
                    {STANDARD_TIPOS_MANEJO.map((tipo) => (
                      <option key={tipo} value={tipo} />
                    ))}
                  </datalist>
                )}
              </div>

              <Input
                label="Responsável Técnico (Opcional)"
                id="responsavel_input"
                value={formData.responsavel_tecnico}
                onChange={(e) => setFormData({ ...formData, responsavel_tecnico: e.target.value })}
                placeholder="Ex: Dr. Roberto Veterinário"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Status do Manejo *
              </label>
              <div className="grid grid-cols-2 gap-2 sm:w-1/2">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: 'andamento' })}
                  className={`p-2.5 rounded-lg border text-xs font-bold transition-all ${
                    formData.status === 'andamento'
                      ? 'bg-amber-500 text-white border-amber-500 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
                  }`}
                >
                  Em Andamento
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, status: 'concluido' })}
                  className={`p-2.5 rounded-lg border text-xs font-bold transition-all ${
                    formData.status === 'concluido'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
                  }`}
                >
                  Concluído (Dar Baixa)
                </button>
              </div>
            </div>

            <div className="pt-1">
              <label htmlFor="obs_sanitario" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Observações Gerais
              </label>
              <textarea
                id="obs_sanitario"
                rows={3}
                value={formData.observacoes}
                onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                placeholder="Anotações adicionais do lote ou do diagnóstico..."
              />
            </div>
          </div>

          {/* SESSÃO 2: MEDICAMENTOS APLICADOS */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900 space-y-4 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center space-x-2">
                <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                  Sessão 2: Medicamentos Aplicados
                </h3>
              </div>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {formData.medicamentos.length} item(s) no protocolo
              </span>
            </div>

            {/* Form de Adicionar Medicamento */}
            <div className="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-100 dark:border-emerald-900/40 space-y-3">
              <Select
                label="Nome do Medicamento (Estoque de Insumos)"
                id="select_med_insumo"
                value={currentMedInsumoId}
                onChange={(e) => setCurrentMedInsumoId(e.target.value)}
                options={insumos.map(i => ({
                  label: `${i.nome_produto} (Estoque: ${i.estoque_atual} ${i.unidade_medida}s)`,
                  value: i.id
                }))}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                  <label htmlFor="dose_med_input" className="flex min-h-10 items-end text-sm font-medium leading-snug text-gray-700 dark:text-gray-300 mb-1">
                    <span>Dose por Animal<span className="block">(ex: 5 ml)</span></span>
                  </label>
                  <Input
                    id="dose_med_input"
                    value={currentMedDose}
                    onChange={(e) => setCurrentMedDose(e.target.value)}
                    placeholder="Ex: 5 ml / animal"
                    noMargin
                  />
                </div>

                <div>
                  <label htmlFor="qtd_med_input" className="flex min-h-10 items-end text-sm font-medium leading-snug text-gray-700 dark:text-gray-300 mb-1">
                    <span>Qtd. Total Consumida (Baixa no Estoque)</span>
                  </label>
                  <Input
                    id="qtd_med_input"
                    type="number"
                    value={currentMedQtd}
                    onChange={(e) => setCurrentMedQtd(Number(e.target.value))}
                    noMargin
                  />
                </div>
              </div>

              <Button
                variant="secondary"
                icon={Plus}
                onClick={handleAddMedicamento}
                className="w-full text-xs font-bold"
              >
                Adicionar Medicamento ao Protocolo
              </Button>
            </div>

            {/* Lista em Tela dos Medicamentos Adicionados */}
            <div>
              <label className="block text-xs font-bold uppercase text-gray-500 dark:text-gray-400 mb-2">
                Medicamentos Vinculados a este Manejo:
              </label>

              {formData.medicamentos.length === 0 ? (
                <p className="text-xs text-gray-400 italic p-3 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
                  Nenhum medicamento adicionado até o momento.
                </p>
              ) : (
                <div className="space-y-2">
                  {formData.medicamentos.map((med, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/60"
                    >
                      <div className="flex items-center space-x-3">
                        <Syringe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <div>
                          <span className="font-bold text-xs text-gray-900 dark:text-white block">
                            {med.nome_produto}
                          </span>
                          <span className="text-[11px] text-gray-500 dark:text-gray-400">
                            Dose: {med.dose} &bull; Total Consumido: {med.quantidade_total}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveMedicamento(index)}
                        className="text-red-500 hover:text-red-700 p-1 rounded-md"
                        title="Remover medicamento"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* SESSÃO 3: GRUPO DE MANEJO */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900 space-y-4 shadow-sm">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-gray-800">
              <div className="flex items-center space-x-2">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                  Sessão 3: Grupo de Manejo
                </h3>
              </div>
              <Badge variant="info">
                {formData.animais_ids.length} animais vinculados
              </Badge>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Vincule animais específicos do rebanho que receberão esta aplicação de vacina/medicação.
            </p>

            <Button
              variant="secondary"
              icon={Users}
              onClick={() => setGroupModalOpen(true)}
              className="w-full text-xs font-bold"
            >
              Criar / Alterar Grupo de Animais ({formData.animais_ids.length} selecionados)
            </Button>

            {animaisVinculados.length === 0 && formData.animais_ids.length > 0 ? (
              <ul className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 p-2 text-sm text-gray-600 dark:text-gray-300">
                {formData.animais_ids.map((id) => (
                  <li key={id} className="py-2 px-3">Animal ID: {id}</li>
                ))}
              </ul>
            ) : formData.animais_ids.length === 0 ? (
              <p className="text-xs text-gray-400 italic p-3 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
                Nenhum animal vinculado a este manejo até o momento.
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-900 text-xs text-gray-500 dark:text-gray-400 font-semibold border-b border-gray-100 dark:border-gray-800">
                    <tr>
                      <th className="py-2.5 px-3">Brinco</th>
                      <th className="py-2.5 px-3">Categoria</th>
                      <th className="py-2.5 px-3">Tipo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {animaisVinculados.map((ani) => (
                      <tr key={ani.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                        <td className="py-2 px-3 font-bold text-gray-900 dark:text-gray-100">{ani.brinco}</td>
                        <td className="py-2 px-3">{ani.categoria}</td>
                        <td className="py-2 px-3 capitalize">{ani.tipo_animal}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* SESSÃO 4: LEMBRETES */}
          <div className="border border-gray-200 dark:border-gray-800 rounded-xl p-4 bg-white dark:bg-gray-900 space-y-4 shadow-sm">
            <div className="flex items-center space-x-2 pb-2 border-b border-gray-100 dark:border-gray-800">
              <Bell className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                Sessão 4: Lembretes Futuros
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.criar_lembrete}
                  onChange={(e) => setFormData({ ...formData, criar_lembrete: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-sm font-bold text-gray-900 dark:text-white">
                  Criar lembrete para o próximo manejo
                </span>
              </label>

              {formData.criar_lembrete && (
                <div className="pl-7 pt-1 animate-fade-in">
                  <Input
                    label="Data Futura do Próximo Manejo / Reforço *"
                    id="data_lembrete_input"
                    type="date"
                    value={formData.data_lembrete}
                    onChange={(e) => setFormData({ ...formData, data_lembrete: e.target.value })}
                  />
                </div>
              )}
            </div>
          </div>
        </fieldset>
      </SlidePanel>
    </>
  );
};
