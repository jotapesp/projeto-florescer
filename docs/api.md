# Referência da API (backend)

Base URL local: `http://localhost:8000`. Todas as rotas estão em `backend/app/main.py`.

**Autenticação:** não há JWT/Bearer. Rotas privadas exigem o header `x-usuario-id: <uuid>` (o ID do usuário logado, obtido no login). O backend consulta a tabela `perfis` para decidir se esse ID tem `role` suficiente. Ver [`arquitetura.md`](arquitetura.md#modelo-de-autenticação-header-confiável-sem-jwt).

---

## `GET /`

Health check simples.

```json
{ "status": "online", "projeto": "Florescer do Amanhã" }
```

## `GET /api/health`

Health check dedicado (usado pelo `HEALTHCHECK` do Docker).

```json
{ "status": "healthy" }
```

---

## `GET /api/arvores`

Lista árvores. Pública.

**Query params:**
- `cadastrado_por` (opcional) — filtra por UUID de quem cadastrou.

**Resposta:**
```json
{
  "status": "sucesso",
  "quantidade": 2,
  "arvores": [
    {
      "id": 1,
      "especie": "Ypê Amarelo",
      "nome_crianca": "Ely Jr.",
      "escola": "Escola Estadual Milton Pinheiro",
      "comunidade": "Comunidade da Aly",
      "data_plantio": "2026-07-07",
      "url_foto_inicial": "https://.../fotos-arvores/....jpg",
      "created_at": "2026-07-07T22:28:52+00:00",
      "cadastrado_por": "uuid-ou-null"
    }
  ]
}
```

## `POST /api/arvores`

Cadastra uma nova árvore. `multipart/form-data`.

**Campos:** `especie`, `nome_crianca`, `escola` (obrigatórios), `comunidade` (opcional), `foto` (arquivo, obrigatório).
**Header opcional:** `x-usuario-id` — se presente, é gravado em `cadastrado_por`.

A foto é comprimida (`utils/image_helper.py`) e enviada ao bucket `fotos-arvores` do Supabase Storage antes de gravar a URL pública no banco.

**Resposta (200):**
```json
{
  "mensagem": "Árvore cadastrada",
  "dados": { "...": "registro inserido, incluindo id" },
  "dados_arvore": { "especie": "...", "nome_crianca": "...", "escola": "...", "comunidade": "..." },
  "performance_imagem": {
    "nome_arquivo": "foto.jpg",
    "tamanho_original_kb": 812.4,
    "tamanho_comprimido_kb": 145.2,
    "reducao_percentual": "82.13%"
  }
}
```

## `GET /api/arvore/{arvore_id}`

Busca uma árvore por ID. Pública. **Retorna uma lista** (não um objeto único) — vazia se não encontrada:

```json
{ "status": "sucesso", "arvore": [ { "...": "..." } ] }
```

---

## `GET /api/arvore/{arvore_id}/historico`

Lista o histórico de fotos de acompanhamento de uma árvore. Pública.

```json
{
  "status": "sucesso",
  "historico": [
    {
      "id": 5,
      "arvore_id": 1,
      "url_foto": "https://.../fotos-arvores/....jpg",
      "comentario": "A muda já está com 40cm",
      "data_atualizacao": "2026-07-08T12:00:00+00:00"
    }
  ]
}
```

## `POST /api/arvore/{arvore_id}/historico`

Adiciona uma foto de acompanhamento. `multipart/form-data`.

**Campos:** `foto` (arquivo, obrigatório), `comentario` (opcional).
**Header obrigatório:** `x-usuario-id` — qualquer usuário autenticado (`user` ou `admin`) pode adicionar.

**Resposta (200):**
```json
{ "mensagem": "Foto de acompanhamento adicionada", "dados": { "...": "registro inserido" } }
```

---

## `POST /api/auth/login`

Login por e-mail/senha.

**Body:**
```json
{ "email": "...", "password": "..." }
```

**Resposta (200):**
```json
{
  "status": "sucesso",
  "mensagem": "Login efetuado com sucesso!",
  "dados_usuario": { "id": "uuid", "email": "...", "role": "user" },
  "session": { "access_token": "...", "refresh_token": "...", "expires_in": 3600 }
}
```

O frontend usa apenas `dados_usuario` (guarda em `localStorage` e envia como `x-usuario-id` daí em diante); `session` está disponível na resposta mas não é usado atualmente para chamadas autenticadas.

**Erro (401):** credenciais inválidas.

## `POST /api/admin/usuarios`

Cadastra um novo usuário. **Somente admin.**

**Header obrigatório:** `x-usuario-id` — precisa ter `role = "admin"` na tabela `perfis`, senão retorna **403**.

**Body:**
```json
{ "email": "...", "password": "...", "role": "user" }
```
(`role` é opcional, default `"user"`; se `"admin"`, o backend também atualiza o `role` do novo usuário na tabela `perfis`.)

**Resposta (200):**
```json
{ "mensagem": "Usuário novo@email.com cadastrado com sucesso!", "id": "uuid-do-novo-usuario" }
```

---

## Erros

Todas as rotas capturam exceções e retornam **500** com `{ "detail": "Erro ao ... : <mensagem>" }`, exceto:
- `403` — ação administrativa sem permissão (`/api/admin/usuarios`).
- `401` — login com credenciais inválidas.
- `422` — corpo/headers obrigatórios ausentes (validação automática do FastAPI/Pydantic).

## CORS

`allow_origins=["*"]`, `allow_credentials=False` — liberado para qualquer origem, coerente com o fato de não usar cookies (autenticação é via header explícito, não sessão de navegador).
