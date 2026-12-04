import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { insumoCategoriasService, InsumoCategoriaRegistrada } from '@/services/insumoCategoriasService';
import { getOfflineSnapshot, saveOfflineSnapshot } from '@/offline/database';
import { useConnectivityStore } from '@/store/useConnectivityStore';

export const INSUMO_CATEGORIAS_QUERY_KEY = ['insumo-categorias'] as const;
const SNAPSHOT_KEY = 'insumo-categorias';

const isOffline = (): boolean => (
  useConnectivityStore.getState().status === 'offline'
  || (typeof navigator !== 'undefined' && !navigator.onLine)
);

export function useInsumoCategorias() {
  const queryClient = useQueryClient();

  const query = useQuery<InsumoCategoriaRegistrada[]>({
    queryKey: INSUMO_CATEGORIAS_QUERY_KEY,
    queryFn: async () => {
      if (isOffline()) {
        const snapshot = await getOfflineSnapshot<InsumoCategoriaRegistrada[]>(SNAPSHOT_KEY);
        return snapshot?.data ?? [];
      }
      try {
        const categorias = await insumoCategoriasService.getAll();
        void saveOfflineSnapshot({
          key: SNAPSHOT_KEY,
          scope: 'insumo-categorias',
          data: categorias,
          capturedAt: new Date().toISOString(),
        }).catch(() => undefined);
        return categorias;
      } catch (error) {
        const snapshot = await getOfflineSnapshot<InsumoCategoriaRegistrada[]>(SNAPSHOT_KEY);
        if (snapshot) return snapshot.data;
        throw error;
      }
    },
  });

  const createMutation = useMutation({
    mutationFn: (nome: string) => insumoCategoriasService.create(nome),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: INSUMO_CATEGORIAS_QUERY_KEY }); },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => insumoCategoriasService.remove(id),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: INSUMO_CATEGORIAS_QUERY_KEY }); },
  });

  return {
    categoriasExtras: query.data ?? [],
    isLoading: query.isPending,
    isOffline: isOffline(),
    createCategoria: createMutation.mutateAsync,
    removeCategoria: removeMutation.mutateAsync,
    isSaving: createMutation.isPending || removeMutation.isPending,
  };
}
