# Plano de Page Quality (High/Highest)

> Versão oficial e versionada do plano originalmente em `extras/planos/plano_page_quality.md` (não versionado). Marque os itens (`- [x]`) conforme forem implementados.

Baseado em `extras/qualidade/General_Guidelines.pdf` (Google Search Quality Rater Guidelines, v10.1, jan/2025) — o documento que define como avaliadores humanos julgam a qualidade de uma página (rating de **Lowest → Low → Medium → High → Highest**).

## Como o rating funciona (resumo)

O rater primeiro checa se a página tem **propósito legítimo e não-enganoso**. Se sim, ela é avaliada em 3 pilares (basta **um** estar forte para subir de nível, mas qualquer um estar fraco já derruba pra Low):

1. **Qualidade do Main Content (MC)** — esforço, originalidade, talento/habilidade.
2. **Reputação** — do site/organização por trás do conteúdo.
3. **E-E-A-T** — Experience, Expertise, Authoritativeness, Trust (o documento é explícito: **Trust é o mais importante dos quatro** — um site pode ter muita experiência/expertise/autoridade e ainda ser considerado de baixa qualidade se não for confiável).

Um ponto que vale destacar porque nos favorece: o documento é explícito em dizer que **sites pequenos, não-comerciais, de organizações locais/comunitárias conseguem nota High/Highest sem precisar "parecer grande ou profissional"** — o que conta é propósito claro, transparência sobre quem está por trás, e conteúdo genuíno/de primeira mão. Isso é exatamente o nosso caso.

O projeto não é YMYL (Your Money or Your Life — saúde, dinheiro, segurança) no sentido comercial, mas **lida com nomes reais e fotos de crianças, publicamente, sem login** — e aí o documento é claro: sites que lidam com dados pessoais/sensíveis precisam de **transparência e informação de contato "extensiva"**, sob risco de cair pra Low/Lowest por "informação inadequada sobre quem é responsável pelo site" ou até por parecerem coletar dados sem propósito legítimo claro. Esse é o ponto mais importante deste documento inteiro — tratado com prioridade máxima abaixo.

---

## 🔴 Prioridade máxima — Transparência e proteção de dados de crianças

Isso não é só "nota de rater" — é o requisito mais citado no documento para qualquer site que lida com dados pessoais, e no nosso caso envolve **crianças reais**. Vale tratar como requisito de produto, não só de SEO.

- [ ] **Página "Política de Privacidade"** — o que é coletado (nome, foto, escola, comunidade), por quê, quem tem acesso, por quanto tempo fica público, como pedir remoção.
- [ ] **Página "Termos de Uso"** — regras básicas de uso do site.
- [ ] **Consentimento explícito no cadastro da árvore** — hoje `CadastroArvore.jsx` não tem nenhum checkbox de autorização. Adicionar algo como "Confirmo que tenho autorização do responsável para publicar o nome e a foto da criança" antes de habilitar o botão de cadastrar.
- [ ] **Reavaliar o que fica público por padrão** — hoje `Home.jsx` mostra nome completo + escola + comunidade + foto de qualquer criança pra qualquer visitante, sem login. Considerar: usar só primeiro nome/apelido publicamente, ou dado completo só visível a logados, dependendo do que os responsáveis autorizarem.
- [ ] **Informação de contato/responsável institucional visível** — hoje não existe rodapé nem página com CNPJ/e-mail/telefone de quem administra o projeto. O documento cita isso literalmente: "sites que lidam com dados sensíveis devem fornecer informação de contato extensiva."

## O que já temos (bom sinal para High)

- [x] **Propósito claro e benéfico**, declarado de forma consistente (Home + página "Sobre o projeto" com o texto institucional completo).
- [x] **Conteúdo original e de primeira mão** — fotos reais de árvores reais, cadastradas por quem realmente participa (`cadastrado_por` rastreia o autor no banco).
- [x] **Nenhum anúncio/conteúdo distrativo** — o documento penaliza pesado ads que atrapalham o conteúdo principal; não temos esse problema.
- [x] **Design limpo, sem elementos enganosos** (sem botões falsos, sem cliques disfarçados, sem design manipulativo) — o oposto do que o documento classifica como "Deceptive Design" (Lowest).
- [x] **Título descreve a página** (`<title>Florescer do Amanhã</title>`) — ainda que estático (ver abaixo).
- [x] **Suíte de testes automatizados** (116 testes — ver [`testes.md`](testes.md)) — não é critério do documento, mas indica manutenção/funcionalidade cuidadosa, o que sustenta um site "bem mantido" (característica citada em High/Highest).

## E-E-A-T — o que falta para reforçar

- [ ] **Autoria visível nos marcos da timeline** — hoje sabemos quem cadastrou a árvore (`cadastrado_por`) mas isso não aparece na tela. Mostrar "adicionado por [nome/instituição]" reforça **Experience** (é alguém que realmente vivenciou aquele plantio).
- [ ] **Página "Sobre" com quem está por trás do projeto** — hoje `SobreProjeto.jsx` tem o texto institucional/missão (ver [`sobre-o-projeto.md`](sobre-o-projeto.md)), mas não diz explicitamente *quem* mantém o projeto (ONG? escola? prefeitura? projeto de extensão universitária?). Isso é literalmente o exemplo do documento de "informação adequada sobre quem é o responsável pelo site".
- [ ] **Presença externa verificável** (Authoritativeness) — link para redes sociais, site da escola/instituição parceira, matéria de jornal local, página oficial de alguma prefeitura/ONG relacionada. Reputação externa é um dos 3 pilares e hoje é zero.
- [ ] **HTTPS em produção** — depende do deploy (Render fornece por padrão), mas vale confirmar explicitamente quando for ao ar; é sinal básico de Trust.

## Qualidade do conteúdo principal (MC)

- [ ] **Enriquecer a página de detalhe da árvore** além da timeline de fotos: pequena descrição da espécie (nome popular + científico, tempo de crescimento esperado), talvez localização aproximada. Hoje o MC é bom mas raso — mais profundidade sobe de Medium para High.
- [ ] **Seção de atualizações/notícias do projeto** (opcional) — o documento valoriza sites "bem mantidos" com atividade recente visível.
- [x] Já evitamos o oposto disso — **nenhum "filler"** (conteúdo de baixo esforço só pra parecer mais completo), que é citado como característica de Low.

## Funcionalidade e higiene técnica ("qualquer outro tópico que caiba")

- [ ] **Título e meta description por página** — hoje todas as rotas compartilham o mesmo `<title>` estático do `index.html` (SPA). Cada página (árvore, sobre, perfil) deveria ter seu próprio título/descrição (ex: via `document.title` no `useEffect` de cada página, ou uma lib como `react-helmet-async`). O documento cita expressamente "o título resume a página" como critério de qualidade.
- [ ] **Página 404 de verdade** — hoje qualquer rota desconhecida silenciosamente renderiza a Home (`<Route path="*" element={<Home />} />`). O documento tem uma seção específica sobre páginas de erro: uma 404 customizada e útil (com busca/links) é vista como Medium-High; uma que "esconde" o erro redirecionando sem explicação pode ler como falta de transparência.
- [ ] **`robots.txt` e `sitemap.xml`** — não existem ainda; ajudam mecanismos de busca a indexar o site corretamente (não é critério do rater, mas é pré-requisito prático pra qualquer nota importar).
- [ ] **Meta tags Open Graph** (título/imagem ao compartilhar link em redes sociais) — ajuda reputação/alcance externo.
- [ ] **Considerar SSR/pre-rendering** (ex: Vite SSG, ou Next.js) — como é SPA 100% client-side, motores de busca dependem de executar JS pra indexar conteúdo; não bloqueante hoje, mas é o tipo de coisa que separa um site "bem mantido tecnicamente" de um mediano.

## Reputação (o pilar mais difícil de controlar rápido)

- [ ] Sem ação de código — isso se constrói com o tempo (menções externas, uso real, avaliações). O documento é claro que **isso não impede nota alta hoje**, mas ajuda a consolidar High→Highest no longo prazo.

---

## Resumo priorizado

| Prioridade | Item | Por quê |
|---|---|---|
| 🔴 Crítico | Consentimento no cadastro + política de privacidade + contato institucional | Maior risco real (crianças) + maior peso no documento (Trust) |
| 🟠 Alto | Autoria visível na timeline + "quem somos" explícito na página Sobre | E-E-A-T (Experience/Authoritativeness), baixo esforço de implementar |
| 🟠 Alto | Título/meta description por página + página 404 real | Citado explicitamente no documento, baixo esforço |
| 🟡 Médio | Enriquecer conteúdo da página da árvore (espécie, contexto) | Sobe qualidade do MC de Medium pra High |
| 🟡 Médio | robots.txt, sitemap, Open Graph | Higiene técnica padrão |
| 🟢 Longo prazo | Reputação externa (redes sociais, imprensa, parcerias visíveis) | Não depende só de código, constrói-se com o tempo |
