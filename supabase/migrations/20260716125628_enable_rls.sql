-- configura o RLS nas tabelas

ALTER TABLE public.arvores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfis ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura pública de árvores" ON public.arvores;
CREATE POLICY "Permitir leitura pública de árvores"
ON public.arvores
FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "Usuários podem ler o próprio perfil" ON public.perfis;
CREATE POLICY "Usuários podem ler o próprio perfil"
ON public.perfis
FOR SELECT
TO public
USING (auth.uid() = id);

ALTER TABLE public.historico_arvore ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.img_posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura pública do historico"
ON public.historico_arvore FOR SELECT TO public USING (true);

CREATE POLICY "Permitir leitura pública de posts"
ON public.posts FOR SELECT TO public USING (true);

CREATE POLICY "Permitir leitura pública de imagens de posts"
ON public.img_posts FOR SELECT TO public USING (true);

ALTER TABLE public.galeria_fotos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura de fotos publicadas"
ON public.galeria_fotos FOR SELECT TO public
USING (publicado = true);

ALTER TABLE public.monitores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.responsaveis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokens_temporarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.galeria_fotos_arvore ENABLE ROW LEVEL SECURITY;
