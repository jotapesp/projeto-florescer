# Testes

**511 testes automatizados** no total — 218 no backend (pytest), 293 no frontend (Vitest, em 46 arquivos). Nenhum dos dois toca rede ou banco real.

## Backend — `backend/tests/` (pytest)

```bash
cd backend
pip install -r requirements-dev.txt   # se ainda não instalado
pytest                                 # suíte completa
pytest tests/test_auth.py              # um arquivo
pytest tests/test_auth.py::test_login_nao_reutiliza_client_administrativo -v   # um teste
```

`pytest.ini` define `pythonpath = .`, então os comandos acima precisam ser rodados a partir de `backend/` (mesma pasta de onde o `uvicorn` roda — `database.py` usa `load_dotenv()`, que sobe diretórios a partir do cwd até achar o `.env` da raiz).

**Como o Supabase é mockado** (`tests/conftest.py`):
- `fake_supabase` — substitui `app.main.supabase` por um `MagicMock`. `tests/helpers.py::chain_mock()` monta um mock onde `.select()/.insert()/.update()/.eq()/.order()` sempre retornam o próprio mock, então qualquer combinação de chamadas encadeadas usada em `main.py` funciona sem reimplementar o query builder do supabase-py.
- `fake_client_login` — substitui `app.main.novo_client_autenticacao` por um client fake isolado.
- `client` — `TestClient` do FastAPI.
- `foto_teste` — gera bytes de uma imagem JPEG real e pequena via Pillow, para simular upload.

**Testes de regressão notáveis:**
- `tests/test_auth.py::test_login_nao_reutiliza_client_administrativo` — garante que o login nunca chama `sign_in_with_password` no client administrativo compartilhado (o bug descrito em [`arquitetura.md`](arquitetura.md)).
- `tests/test_arvores.py` — vários dos campos de data (`data_semeadura`, `data_plantio`, `data_evento`) são comparados com `==` direto contra uma string (não `str(valor) ==`), de propósito: um objeto `datetime.date` bruto também "parece certo" com `str()` (`str(date(2026,5,1)) == "2026-05-01"` é `True`), mas quebra a serialização JSON de verdade contra o Supabase (`fake_supabase` mocka a chamada e não pega isso). Já aconteceu de um campo assim ir pro dict de inserção sem `.isoformat()` e só quebrar em produção.

Arquivos: `test_health.py`, `test_arvores.py`, `test_auth.py`, `test_admin.py`, `test_vincular_usuario.py`, `test_monitores_responsaveis.py`, `test_consentimento.py`, `test_galeria.py`, `test_blog.py`, `test_schemas.py`, `test_image_helper.py`, `test_qrcode_helper.py`, `test_database.py`.

`tests/helpers.py::CHAIN_METHODS` precisa listar explicitamente todo método do query builder do postgrest-py usado em algum lugar de `main.py` (`select`, `insert`, `update`, `delete`, `eq`, `filter`, `in_`, `order`, `range`) — se uma rota nova passar a usar um método que ainda não está nessa tupla (ex.: `.filter()` ou `.in_()`, ambos adicionados reativamente quando usados pela primeira vez), o mock encadeado quebra silenciosamente em vez de simular a chamada.

## Frontend — `frontend/tests/` (Vitest + Testing Library)

```bash
cd frontend
npm test                                        # suíte completa
npm run test:watch                              # modo watch
npx vitest run tests/pages/Login.test.jsx       # um arquivo
```

`tests/setup.js` importa os matchers do `@testing-library/jest-dom`, limpa `localStorage` e chama `vi.clearAllMocks()` após cada teste — sem isso, mocks como `api.post`/`api.get` acumulam chamadas de um teste pro outro dentro do mesmo arquivo (já causou um falso positivo real: um teste que checava `toHaveBeenCalledOnce()` via contando também a chamada do teste anterior). `tests/test-utils.jsx` expõe `renderComProvedores` (envolve o componente em `MemoryRouter` + `AuthProvider` + `AcessoTemporarioProvider`, já que a maioria das telas pode acessar qualquer um dos dois contextos de autenticação) e helpers para pré-popular o usuário logado no `localStorage` antes da montagem.

Páginas que chamam a API mockam `services/api` com uma factory explícita:
```js
vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
```
(mockar a instância do Axios automaticamente não funciona de forma confiável).

### Pegadinhas de ambiente já resolvidas

Se um teste que usa `localStorage`, upload de arquivo ou mapa começar a falhar "do nada", cheque isto antes de suspeitar do componente:

1. **`localStorage` experimental do Node conflita com o do jsdom.** O Node 22+ tem um global `localStorage` próprio (atrás da flag `--localstorage-file`) que sobrepõe o do jsdom. Por isso os scripts `test`/`test:watch` rodam com `NODE_OPTIONS=--no-experimental-webstorage` (via `cross-env`, no `package.json`).
2. **jsdom não valida corretamente `input[type=file][required]`.** `.files` é preenchido normalmente por `userEvent.upload`, mas `.validity.valid` continua `false`, bloqueando o submit nativo do form silenciosamente (sem erro visível). Onde isso ocorre (ex: `CadastroArvore.test.jsx`), o teste dispara `fireEvent.submit(form)` diretamente em vez de clicar no botão, contornando a validação nativa do jsdom.
3. **`react-leaflet` não roda de verdade no jsdom** (sem tiles reais, sem `getBoundingClientRect`). Qualquer teste que renderiza `MapaArvore`, `PainelMapa` ou `MapaTodasArvores` (direta ou indiretamente, como `DetalheArvore.test.jsx` e `TodasArvores.test.jsx`) mocka `react-leaflet` inteiro via `vi.mock` — `MapContainer`/`TileLayer`/`Marker`/`Popup` viram `<div>`s com os props relevantes em atributos `data-*`, e `useMap()` retorna um objeto com métodos `vi.fn()`. Os testes verificam que os componentes recebem as coordenadas certas, não a renderização real do Leaflet.
4. **`navigator.geolocation` não existe no jsdom por padrão.** `CadastroArvore.test.jsx` define `navigator.geolocation = { getCurrentPosition: vi.fn(...) }` num `beforeEach` (sucesso por padrão, pra não afetar os testes que não têm relação com localização) e sobrescreve esse mock nos testes específicos de geolocalização pra simular falha/negação e o fluxo de novo pedido.
5. **Campos `date` (sem hora) mudam de dia dependendo do fuso do ambiente.** `data_semeadura`/`data_plantio`/`data_evento` chegam do backend como `"YYYY-MM-DD"`. `new Date("2026-07-15")` é interpretado como meia-noite UTC — `.toLocaleDateString()` então converte pro fuso local, caindo um dia pra trás em fusos atrás de UTC (o ambiente de dev roda em `America/Campo_Grande`, UTC-4, então esse bug se manifesta de verdade nos testes locais, não é só teórico). `frontend/src/utils/parseDataSegura.js` corrige isso detectando uma data pura e forçando a interpretação como fuso local (`new Date(data + "T00:00:00")`); qualquer novo lugar que formate `data_semeadura`/`data_plantio`/`data_evento` deve passar por ele em vez de `new Date()` direto.

### Estrutura de testes

```
frontend/tests/
├── setup.js
├── test-utils.jsx
├── components/   # CampoDataOpcional, CamposArvoreExtras, CarrosselArvores, DetalheVinculosUsuario,
│                 # FileInput, FormularioAcompanhamento, FormularioEnviarFoto, FormularioPost,
│                 # GaleriaFotos, GerarTokenResponsavel, IconButton, Lightbox, ListaArvores, Loading,
│                 # MapaArvore, MapaLocalizacaoManual, MapaTodasArvores, Navbar, NomeComCodigo,
│                 # PainelDireito, PainelEvento, PainelEventoInicial, PainelHistorico,
│                 # PainelLocalizacaoManual, PainelMapa, PopupAssociarArvores, PopupEditarVinculoPessoa,
│                 # PopupVinculoPessoa, PostCard, ProtectedRoute, Timeline, TreeCard
├── context/      # AuthContext
├── services/     # api.js (interceptor)
├── pages/        # AcessoTemporario, ArvoresResponsavel, CadastroArvore, DetalheArvore, EditarArvore,
│                 # Home, Login, Perfil, SobreProjeto, TodasArvores
└── utils/        # nomeExibicao, parseDataSegura
```

Três componentes não têm um arquivo de teste próprio — `PopupSelecionarPessoa.jsx`, `ProtectedRouteTemporario.jsx` e o contexto `AcessoTemporarioContext.jsx` — mas são exercitados indiretamente por testes de página que os usam (`CadastroArvore.test.jsx`, `ArvoresResponsavel.test.jsx`).

## O que não é coberto

- Não há testes end-to-end (Playwright/Cypress) rodando um navegador real.
- Não há testes de integração reais contra o Supabase (por decisão — ver acima).
- O deploy (Docker/Render) é validado manualmente, não em CI (não há CI configurado ainda).
