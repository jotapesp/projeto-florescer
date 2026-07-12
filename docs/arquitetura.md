# Arquitetura

## Visão geral

```
┌─────────────┐      HTTP (JSON / multipart)      ┌──────────────┐      supabase-py     ┌───────────────┐
│  Frontend   │ ─────────────────────────────────▶ │   Backend    │ ────────────────────▶ │   Supabase    │
│ React/Vite  │ ◀───────────────────────────────── │   FastAPI    │ ◀──────────────────── │ Postgres/Auth/│
└─────────────┘                                    └──────────────┘                       │    Storage    │
                                                                                            └───────────────┘
```

- O **frontend** é uma SPA (React Router) que nunca fala diretamente com o Supabase — todas as chamadas passam pelo backend.
- O **backend** é a única camada que possui as chaves do Supabase. Ele expõe uma API REST simples e delega autenticação, banco e armazenamento de arquivos ao Supabase.
- O **Supabase** fornece Postgres (tabelas `arvores`, `historico_arvore`, `monitores`, `responsaveis`, `tokens_temporarios`, `galeria_fotos`, `galeria_fotos_arvore`, `posts`, `img_posts`, `perfis`), Auth (login/senha) e Storage (buckets `fotos-arvores`, `qrcodes`, `fotos-publicas`), além de um job agendado (`pg_cron`) para expirar tokens temporários. Ver [`banco-de-dados.md`](banco-de-dados.md) para o schema completo.

## Backend (`backend/app/`)

Tudo vive em um único `main.py` (~1180 linhas, sem sub-routers ainda) mais schemas e utilitários de apoio. Ver [`api.md`](api.md) para a referência completa de rotas.

### `database.py` — dois clients Supabase, de propósito

```python
supabase = create_client(url, SUPABASE_KEY)          # secret key — operações privilegiadas
def novo_client_autenticacao():
    return create_client(url, SUPABASE_PUB_KEY)        # chave pública, descartável — só para login
```

- **`supabase`** (singleton, secret key): usado para toda leitura/escrita em todas as tabelas de negócio e para chamadas administrativas (`auth.admin.create_user`, `auth.admin.list_users`, `auth.admin.get_user_by_id`).
- **`novo_client_autenticacao()`**: cria uma instância **nova a cada login** (email/senha ou token temporário), usando a chave pública.

**Por que essa separação existe:** o SDK `supabase-py` guarda a sessão de autenticação ativa dentro da própria instância do client. Se o login (`sign_in_with_password`) fosse chamado no client `supabase` compartilhado, a sessão desse client global passaria a ser a do usuário que acabou de logar — e qualquer chamada administrativa seguinte (de qualquer request, de qualquer usuário) rodaria com o token desse usuário comum em vez da secret key, falhando com `"User not allowed"`. Esse foi um bug real, encontrado e corrigido durante o desenvolvimento (há um teste de regressão específico para isso, ver [`testes.md`](testes.md)).

### Modelo de autenticação: header confiável, sem JWT

Não há verificação de token JWT no backend. O frontend envia o UUID do usuário logado no header `x-usuario-id` em toda requisição que precisa dele; as rotas consultam a tabela `perfis` para saber o `role` (`user`/`admin`) desse ID e autorizar (ou não) ações administrativas. É uma decisão deliberada para o escopo atual do projeto, não uma omissão.

**Vale destacar que essa checagem não é uniforme entre rotas** — hoje coexistem, de propósito ou não, quatro níveis de exigência: rotas totalmente públicas mesmo cadastrando dados (`POST /api/monitores`, `POST /api/responsaveis`, `POST /api/arvores`), rotas que exigem o header mas não checam `role` nenhum (`POST /api/arvore/{id}/historico`, `POST /api/galeria`), rotas com checagem de dono-ou-admin (`POST /api/arvore/{id}/editar`), e rotas admin-only com o padrão recorrente:
```python
checa_perfil = supabase.table("perfis").select("role").eq("id", x_usuario_id).execute()
if not checa_perfil.data or checa_perfil.data[0]["role"] != "admin":
    raise HTTPException(status_code=403, detail="...")
```
Ver [`api.md`](api.md#padrões-de-autorização-resumo) para a tabela completa de qual rota usa qual padrão.

Um segundo mecanismo de acesso existe para responsáveis sem conta de login: **token temporário** (`{uuid}#{chave}`, tabela `tokens_temporarios`), consumido por `POST /api/auth/login/temporario`. É intencionalmente independente do fluxo de `x-usuario-id`/Supabase Auth — ver a seção equivalente no frontend abaixo e [`api.md`](api.md#acesso-temporário-responsável-sem-login).

### `utils/`

- **`image_helper.py`** — `compress_image()` redimensiona (largura máxima, mantendo proporção) e reencoda para JPEG via Pillow. Usada em todo upload de foto (árvore, histórico, galeria).
- **`key.py`** — `random_key()` gera uma chave hexadecimal aleatória (`secrets.token_hex(8)`), usada como `chave_verificacao` dos tokens temporários.
- **`qrcode_helper.py`** — `generate_qrcode()` gera a imagem JPEG do QR code que aponta para a página pública de cada árvore, via biblioteca `qrcode`.

## Frontend (`frontend/src/`)

SPA baseada em funcionalidades (feature-based), roteada com `react-router-dom`. 10 páginas: `Home`, `TodasArvores`, `DetalheArvore`, `SobreProjeto`, `Login`, `Perfil`, `CadastroArvore`, `EditarArvore`, `AcessoTemporario`, `ArvoresResponsavel`. Ver [`structure.md`](structure.md) para o inventário completo de arquivos.

- **`context/AuthContext.jsx`** — guarda `{ id, email, role }` em memória + `localStorage` (chave `florescer_usuario`). Sem renovação de token (coerente com o modelo de autenticação do backend, que não usa JWT).
- **`context/AcessoTemporarioContext.jsx`** — segundo contexto de autenticação, paralelo e independente do primeiro, para responsáveis que acessam via token temporário em vez de conta. Guarda `{ id }` do responsável em `localStorage` (chave `florescer_acesso_temporario`), mesmo padrão de `useState(lerFromStorage)` do `AuthContext`. Um usuário pode estar autenticado nos dois contextos simultaneamente (`Navbar.jsx` prioriza `AuthContext` quando isso acontece).
- **`services/api.js`** — instância única do Axios; um interceptor injeta `x-usuario-id` a partir do `florescer_usuario` do `localStorage` em toda requisição, quando existe um usuário logado (não injeta nada para o acesso temporário — as páginas desse fluxo passam o ID do responsável explicitamente como query param, já que o backend nem usa `x-usuario-id` nessas rotas).
- **`components/ProtectedRoute.jsx`** / **`components/ProtectedRouteTemporario.jsx`** — dois guards de rota independentes, um por contexto de autenticação; redirecionam para `/login` ou `/acesso-temporario` respectivamente.
- **`components/Timeline.jsx` + `components/Lightbox.jsx`** — a página de detalhe da árvore une o evento inicial (semeadura/plantio) com o histórico de acompanhamento numa única linha do tempo (vertical no mobile, zigzag/"boustrophedon" no desktop); clicar num marco abre `PainelEventoInicial` ou `PainelHistorico` (detalhe completo), fotos abrem em `Lightbox`.
- **Mapas (`react-leaflet`)** — `MapaArvore` (um marcador, localização de uma árvore), `MapaTodasArvores` (todos os marcadores, com auto-fit de bounds), `MapaLocalizacaoManual` (marcador arrastável, usado no cadastro/edição de árvore para corrigir a geolocalização automática). Cada um tem um painel-wrapper (`PainelMapa`, `PainelLocalizacaoManual`) que lida com o modal e o bug conhecido do Leaflet de não recalcular o tamanho do mapa quando nasce dentro de um elemento inicialmente oculto (`invalidateSize`). `constants/localizacaoPadrao.js` define `FIGUEIRAO`, o centro padrão do mapa quando não há nenhuma coordenada real (a cidade onde o projeto roda).
- **Blog/posts** — `Home.jsx` combina um carrossel das árvores mais recentes (`CarrosselArvores`) com um feed paginado de posts (`PostCard`, `FormularioPost`); admins publicam/editam/apagam via `/api/posts*`. Posts podem anexar até 2 imagens, escolhidas entre upload novo ou uma foto já existente na galeria (`GaleriaFotos` em modo de seleção).
- **Monitores / responsáveis / acesso temporário** — `Perfil.jsx` (visão admin) permite cadastrar usuários já vinculando um monitor/responsável legal (`PopupVinculoPessoa`), editar vínculos de um usuário existente (`DetalheVinculosUsuario` + `PopupEditarVinculoPessoa`), e gerar tokens de acesso temporário para responsáveis sem conta (`GerarTokenResponsavel`). O responsável usa esse token em `AcessoTemporario.jsx` e daí em diante vê só suas árvores e fotos em `ArvoresResponsavel.jsx`.
- **Tailwind CSS v4** (via plugin `@tailwindcss/vite`, sem `tailwind.config.js`) — paleta de verdes (`forest-50` a `forest-900`) e acento de "bark" (marrom), fontes (Fraunces para títulos, Inter para o corpo) definidas via `@theme` diretamente em `src/index.css`.

## Decisões notáveis (e porquês)

| Decisão | Motivo |
|---|---|
| Autenticação via header confiável, não JWT | Escopo do MVP; simplifica o backend, aceitável pois o backend é a única camada com acesso ao banco |
| Dois clients Supabase (admin vs. login) | Corrige o bug de sessão compartilhada descrito acima |
| Acesso temporário via token (`{uuid}#{chave}`), independente do Supabase Auth | Responsáveis não têm conta de login; token expira sozinho (`pg_cron`) sem exigir gestão de contas descartáveis no Auth |
| `galeria_fotos_arvore` como tabela de junção (many-to-many) em vez de coluna `id_arvore` direta em `galeria_fotos` | Uma foto (ex.: de turma) pode pertencer a mais de uma árvore/criança ao mesmo tempo |
| `monitores`/`responsaveis` como tabelas próprias, com `user_id` opcional | Uma árvore pode ter monitor/responsável cadastrados antes (ou sem nunca ter) uma conta de login vinculada — cadastro e vínculo de conta são independentes |
| Confirmação de consentimento de imagem manual (não automática no cadastro) | Publicar nome/foto de criança sem login exige controle explícito de autorização, não um checkbox que qualquer um marca ao cadastrar — ver [`plano-qualidade.md`](plano-qualidade.md) |
| SPA client-side (sem SSR) | Simplicidade de deploy (Vite + Nginx estático); ver [`deploy.md`](deploy.md) para o trade-off de indexação por buscadores |
| Fotos do plantio e do histórico unificadas na Timeline | Elimina duplicação visual (card grande + lista separada) e conta a história da árvore de forma cronológica |
| `arvores.cadastrado_por` (FK para `auth.users`) | Permite ao usuário comum ver só as árvores que ele mesmo cadastrou, sem precisar de uma tabela de permissões separada |
