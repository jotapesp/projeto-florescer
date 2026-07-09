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
- O **Supabase** fornece Postgres (tabelas `arvores`, `historico_arvore`, `perfis`), Auth (login/senha) e Storage (bucket `fotos-arvores`).

## Backend (`backend/app/`)

Tudo vive em um único `main.py` (sem sub-routers ainda) mais dois módulos de apoio:

### `database.py` — dois clients Supabase, de propósito

```python
supabase = create_client(url, SUPABASE_KEY)          # secret key — operações privilegiadas
def novo_client_autenticacao():
    return create_client(url, SUPABASE_PUB_KEY)        # chave pública, descartável — só para login
```

- **`supabase`** (singleton, secret key): usado para toda leitura/escrita em `arvores`, `historico_arvore`, `perfis`, e para chamadas administrativas (`auth.admin.create_user`).
- **`novo_client_autenticacao()`**: cria uma instância **nova a cada login**, usando a chave pública.

**Por que essa separação existe:** o SDK `supabase-py` guarda a sessão de autenticação ativa dentro da própria instância do client. Se o login (`sign_in_with_password`) fosse chamado no client `supabase` compartilhado, a sessão desse client global passaria a ser a do usuário que acabou de logar — e qualquer chamada administrativa seguinte (de qualquer request, de qualquer usuário) rodaria com o token desse usuário comum em vez da secret key, falhando com `"User not allowed"`. Esse foi um bug real, encontrado e corrigido durante o desenvolvimento (há um teste de regressão específico para isso, ver [`testes.md`](testes.md)).

### Modelo de autenticação: header confiável, sem JWT

Não há verificação de token JWT no backend. O frontend envia o UUID do usuário logado no header `x-usuario-id` em toda requisição; as rotas consultam a tabela `perfis` para saber o `role` (`user`/`admin`) desse ID e autorizar (ou não) ações administrativas. É uma decisão deliberada para o escopo atual do projeto, não uma omissão — ver [`api.md`](api.md) para o detalhe de quais rotas exigem esse header.

### `utils/image_helper.py`

`compress_image()` redimensiona (largura máxima, mantendo proporção) e reencoda para JPEG via Pillow. Usada tanto no cadastro de árvore quanto no upload de fotos de acompanhamento.

## Frontend (`frontend/src/`)

SPA baseada em funcionalidades (feature-based), roteada com `react-router-dom`. Páginas: `Home`, `DetalheArvore`, `Login`, `Perfil`, `CadastroArvore`, `SobreProjeto`.

- **`context/AuthContext.jsx`** — guarda `{ id, email, role }` em memória + `localStorage` (chave `florescer_usuario`). Sem renovação de token (coerente com o modelo de autenticação do backend, que não usa JWT).
- **`services/api.js`** — instância única do Axios; um interceptor injeta `x-usuario-id` a partir do `localStorage` em toda requisição, quando existe um usuário logado.
- **`components/ProtectedRoute.jsx`** — redireciona para `/login` quando não autenticado; protege `/perfil` e `/cadastrar-arvore`.
- **`components/Timeline.jsx` + `components/Lightbox.jsx`** — a página de detalhe da árvore une a foto do dia do plantio com o histórico de fotos em uma única linha do tempo (vertical no mobile, horizontal com quebra de linha no desktop); clicar numa foto abre o `Lightbox` (overlay com a imagem ampliada).
- **Tailwind CSS v4** — paleta de verdes (`forest-50` a `forest-900`) e fontes (Fraunces para títulos, Inter para o corpo) definidas via `@theme` diretamente em `src/index.css`, sem `tailwind.config.js`.

## Decisões notáveis (e porquês)

| Decisão | Motivo |
|---|---|
| Autenticação via header confiável, não JWT | Escopo do MVP; simplifica o backend, aceitável pois o backend é a única camada com acesso ao banco |
| Dois clients Supabase (admin vs. login) | Corrige o bug de sessão compartilhada descrito acima |
| SPA client-side (sem SSR) | Simplicidade de deploy (Vite + Nginx estático); ver [`deploy.md`](deploy.md) para o trade-off de indexação por buscadores |
| Fotos do plantio e do histórico unificadas na Timeline | Elimina duplicação visual (card grande + lista separada) e conta a história da árvore de forma cronológica |
| `arvores.cadastrado_por` (FK para `auth.users`) | Permite ao usuário comum ver só as árvores que ele mesmo cadastrou, sem precisar de uma tabela de permissões separada |
