import { supabase } from '@/integrations/supabase/client';

export interface InsumoCategoriaRegistrada {
  id: string;
  nome: string;
}

export const insumoCategoriasService = {
  async getAll(): Promise<InsumoCategoriaRegistrada[]> {
    const { data, error } = await supabase
      .from('insumo_categorias')
      .select('id, nome')
      .order('nome', { ascending: true });

    if (error) throw error;
    return (data ?? []) as InsumoCategoriaRegistrada[];
  },

  async create(nome: string): Promise<InsumoCategoriaRegistrada> {
    const { data, error } = await supabase
      .from('insumo_categorias')
      .insert({ id: `cat-${crypto.randomUUID()}`, nome })
      .select('id, nome')
      .single();

    if (error) throw error;
    return data as InsumoCategoriaRegistrada;
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('insumo_categorias').delete().eq('id', id);
    if (error) throw error;
  },
};
