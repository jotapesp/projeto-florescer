# Testes

**265 testes automatizados** no total — 110 no backend (pytest), 155 no frontend (Vitest). Nenhum dos dois toca rede ou banco real.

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

**Teste de regressão notável:** `tests/test_auth.py::test_login_nao_reutiliza_client_administrativo` — garante que o login nunca chama `sign_in_with_password` no client administrativo compartilhado (o bug descrito em [`arquitetura.md`](arquitetura.md)).

Arquivos: `test_health.py`, `test_arvores.py`, `test_auth.py`, `test_admin.py`, `test_galeria.py`, `test_blog.py`, `test_schemas.py`, `test_image_helper.py`, `test_qrcode_helper.py`, `test_database.py`.

## Frontend — `frontend/tests/` (Vitest + Testing Library)

```bash
cd frontend
npm test                                        # suíte completa
npm run test:watch                              # modo watch
npx vitest run tests/pages/Login.test.jsx       # um arquivo
```

`tests/setup.js` importa os matchers do `@testing-library/jest-dom`, limpa `localStorage` e chama `vi.clearAllMocks()` após cada teste — sem isso, mocks como `api.post`/`api.get` acumulam chamadas de um teste pro outro dentro do mesmo arquivo (já causou um falso positivo real: um teste que checava `toHaveBeenCalledOnce()` via contando também a chamada do teste anterior). `tests/test-utils.jsx` expõe `renderComProvedores` (envolve o componente em `MemoryRouter` + `AuthProvider`) e helpers para pré-popular o usuário logado no `localStorage` antes da montagem.

Páginas que chamam a API mockam `services/api` com uma factory explícita:
```js
vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));
```
(mockar a instância do Axios automaticamente não funciona de forma confiável).

### Duas pegadinhas de ambiente já resolvidas

Se um teste que usa `localStorage` ou upload de arquivo começar a falhar "do nada", cheque isto antes de suspeitar do componente:

1. **`localStorage` experimental do Node conflita com o do jsdom.** O Node 22+ tem um global `localStorage` próprio (atrás da flag `--localstorage-file`) que sobrepõe o do jsdom. Por isso os scripts `test`/`test:watch` rodam com `NODE_OPTIONS=--no-experimental-webstorage` (via `cross-env`, no `package.json`).
2. **jsdom não valida corretamente `input[type=file][required]`.** `.files` é preenchido normalmente por `userEvent.upload`, mas `.validity.valid` continua `false`, bloqueando o submit nativo do form silenciosamente (sem erro visível). Onde isso ocorre (ex: `CadastroArvore.test.jsx`), o teste dispara `fireEvent.submit(form)` diretamente em vez de clicar no botão, contornando a validação nativa do jsdom.

### Estrutura de testes

```
frontend/tests/
├── setup.js
├── test-utils.jsx
├── components/   # Navbar, TreeCard, ProtectedRoute, Loading, FileInput, Timeline, Lightbox,
│                 # IconButton, GaleriaFotos, FormularioEnviarFoto, CarrosselArvores,
│                 # PainelDireito, PostCard, FormularioPost, PainelHistorico,
│                 # CampoDataOpcional, CamposArvoreExtras, FormularioAcompanhamento
├── context/      # AuthContext
├── services/     # api.js (interceptor)
└── pages/        # Home, TodasArvores, Login, DetalheArvore, Perfil, CadastroArvore,
                  # EditarArvore, SobreProjeto
```

## O que não é coberto

- Não há testes end-to-end (Playwright/Cypress) rodando um navegador real.
- Não há testes de integração reais contra o Supabase (por decisão — ver acima).
- O deploy (Docker/Render) é validado manualmente, não em CI (não há CI configurado ainda).
