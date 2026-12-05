CREATE OR REPLACE FUNCTION public.get_dashboard_summary()
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  SELECT jsonb_build_object(
    'total_animais', (SELECT count(*) FROM public.animais),
    'animais_ativos', (SELECT count(*) FROM public.animais WHERE status = 'ativo'),
    'vacas_count', (SELECT count(*) FROM public.animais WHERE tipo_animal IN ('vaca', 'novilha')),
    'bezerros_count', (SELECT count(*) FROM public.animais WHERE tipo_animal IN ('bezerro', 'bezerra')),
    'touros_count', (SELECT count(*) FROM public.animais WHERE tipo_animal IN ('touro', 'garrote')),
    'categorias', jsonb_build_object(
      'PO', (SELECT count(*) FROM public.animais WHERE categoria = 'PO'),
      'PA', (SELECT count(*) FROM public.animais WHERE categoria = 'PA'),
      'PC', (SELECT count(*) FROM public.animais WHERE categoria = 'PC'),
      'CO', (SELECT count(*) FROM public.animais WHERE categoria = 'CO')
    ),
    'gmd_medio', (SELECT round(avg(gmd_calculado)::numeric, 2) FROM public.pesagens WHERE gmd_calculado IS NOT NULL),
    'pesagens_com_gmd', (SELECT count(*) FROM public.pesagens WHERE gmd_calculado IS NOT NULL),
    'dg_total', (SELECT count(*) FROM public.eventos_reproducao WHERE resultado_dg IN ('cheia', 'vazia')),
    'dg_cheias', (SELECT count(*) FROM public.eventos_reproducao WHERE resultado_dg = 'cheia'),
    'estoque_critico_total', (SELECT count(*) FROM public.insumos WHERE estoque_atual <= estoque_minimo),
    'estoque_critico', COALESCE((SELECT jsonb_agg(to_jsonb(items)) FROM (
      SELECT id, nome_produto, unidade_medida, estoque_minimo, estoque_atual
      FROM public.insumos
      WHERE estoque_atual <= estoque_minimo
      ORDER BY (estoque_minimo - estoque_atual) DESC, nome_produto ASC
      LIMIT 20
    ) items), '[]'::jsonb),
    'receitas', COALESCE((SELECT receitas_pagas FROM public.financeiro_resumos WHERE id = 'global'), 0),
    'despesas', COALESCE((SELECT despesas_pagas FROM public.financeiro_resumos WHERE id = 'global'), 0),
    'pendentes', COALESCE((SELECT receitas_pendentes + despesas_pendentes FROM public.financeiro_resumos WHERE id = 'global'), 0),
    'saldo', COALESCE((SELECT saldo FROM public.financeiro_resumos WHERE id = 'global'), 0)
  )
$function$;