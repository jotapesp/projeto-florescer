# Referência da API (backend)

Base URL local: `http://localhost:8000`. Todas as rotas estão em `backend/app/main.py` (arquivo único, sem sub-routers).

**Autenticação:** não há JWT/Bearer. Rotas privadas exigem o header `x-usuario-id: <uuid>` (o ID do usuário logado, obtido no login). O backend consulta a tabela `perfis` para decidir se esse ID tem `role` suficiente. O header é **enviado pelo cliente e nunca verificado criptograficamente** — é um modelo de confiança no frontend, não uma sessão real. Ver [`arquitetura.md`](arquitetura.md#modelo-de-autenticação-header-confiável-sem-jwt).

Além do login por e-mail/senha, existe um segundo mecanismo de acesso para responsáveis sem conta: um **token temporário** (`{uuid}#{chave}`), ver seção [Acesso temporário](#acesso-temporário-responsável-sem-login).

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

## Árvores

### `GET /api/arvores`

Lista árvores. Pública.

**Query params (todos opcionais):**
- `cadastrado_por` — filtra por UUID de quem cadastrou.
- `sem_monitor` (bool) — só árvores com `id_monitor IS NULL`.
- `sem_responsavel` (bool) — só árvores com `id_responsavel_legal IS NULL`.
- `id_monitor` (int) — filtra por monitor vinculado.
- `id_responsavel_legal` (int) — filtra por responsável legal vinculado.

Resultado sempre ordenado por `created_at desc`.

**Resposta:**
```json
{
  "status": "sucesso",
  "quantidade": 2,
  "arvores": [
    {
      "id": 1,
      "especie": "Ypê Amarelo",
      "nome_cientifico": "Handroanthus albus",
      "nome_crianca": "Ely Jr.",
      "escola": "Escola Estadual Milton Pinheiro",
      "comunidade": "Comunidade da Aly",
      "turma": "Jardim II",
      "local_destino": "Praça Central",
      "data_semeadura": "2026-05-01",
      "data_plantio": "2026-07-07",
      "latitude": -18.678,
      "longitude": -53.637,
      "id_aluno": null,
      "id_comunidade": null,
      "id_escola": null,
      "condicao_inicial": "semeada_pelo_aluno",
      "id_monitor": 3,
      "id_responsavel_legal": 5,
      "consentimento_imagem": false,
      "data_consentimento": null,
      "url_foto_inicial": "https://.../fotos-arvores/....jpg",
      "url_qrcode": "https://.../qrcodes/....jpg",
      "created_at": "2026-07-07T22:28:52+00:00",
      "cadastrado_por": "uuid-ou-null"
    }
  ]
}
```

### `POST /api/arvores`

Cadastra uma nova árvore. `multipart/form-data`.

**Campos obrigatórios:** `especie`, `nome_crianca`, `escola`.
**Campos opcionais:** `comunidade`, `foto` (arquivo), `nome_cientifico`, `turma`, `local_destino`, `data_semeadura` (date), `data_plantio` (date), `latitude`/`longitude` (float), `id_monitor`/`id_responsavel_legal` (int).
**Header opcional:** `x-usuario-id` — se presente, é gravado em `cadastrado_por`. **Não há checagem de autenticação nesta rota** — cadastrar árvore funciona mesmo sem o header.

Fluxo:
1. Se `foto` vier, é comprimida (`utils/image_helper.py`) e enviada ao bucket `fotos-arvores`.
2. Insere a linha em `arvores`.
3. Gera um QR code (`utils/qrcode_helper.py`) apontando para `{FRONTEND_URL}/arvore/{id}`, sobe pro bucket `qrcodes` e faz um `UPDATE` gravando `url_qrcode`. **Se essa etapa falhar, o erro só é logado (`print`) — não derruba a requisição**, então uma árvore pode ficar sem QR code sem que o cliente perceba pela resposta.

**Resposta (200):**
```json
{
  "mensagem": "Árvore cadastrada",
  "dados": { "...": "registro inserido, já com url_qrcode se deu certo" },
  "dados_arvore": { "especie": "...", "nome_crianca": "...", "escola": "...", "comunidade": "..." },
  "performance_imagem": {
    "nome_arquivo": "foto.jpg",
    "tamanho_original_kb": 812.4,
    "tamanho_comprimido_kb": 145.2,
    "reducao_percentual": "82.13%"
  },
  "qrcode": { "nome_arquivo": "1_qrcode_....jpg", "url": "https://.../qrcodes/....jpg" }
}
```

### `POST /api/arvore/{arvore_id}/editar`

Edita uma árvore existente. `multipart/form-data`, mesmos campos do cadastro (obrigatórios/opcionais idênticos), `foto` opcional substitui a foto atual (se omitida, mantém a existente).

**Header obrigatório:** `x-usuario-id`. Autorização: **dono ou admin** — permitido se `x_usuario_id == cadastrado_por` da árvore, OU se o `role` desse usuário em `perfis` é `admin`. Caso contrário, **403**.

**Erros:** `404` se a árvore não existe; `403` sem permissão; `500` genérico (inclusive se o `UPDATE` não retornar dados).

**Resposta (200):**
```json
{ "mensagem": "Edição da árvore 1 realizada", "dados_novos": [ { "...": "linha atualizada" } ] }
```

### `GET /api/arvore/{arvore_id}`

Busca uma árvore por ID. Pública. **Retorna uma lista** (não um objeto único) — vazia se não encontrada, sem levantar 404:

```json
{ "status": "sucesso", "arvore": [ { "...": "..." } ] }
```

---

## Histórico (linha do tempo de acompanhamento)

### `GET /api/arvore/{arvore_id}/historico`

Lista o histórico de fotos/eventos de acompanhamento de uma árvore. Pública. Ordenado por `data_atualizacao desc`.

```json
{
  "status": "sucesso",
  "historico": [
    {
      "id": 5,
      "arvore_id": 1,
      "url_foto": "https://.../fotos-arvores/....jpg",
      "comentario": "A muda já está com 40cm",
      "altura_cm": 40.0,
      "etapa": "estufa",
      "data_evento": "2026-07-05",
      "registrado_por": "uuid",
      "data_atualizacao": "2026-07-08T12:00:00+00:00"
    }
  ]
}
```

`etapa` é o enum Postgres `stage`: `semeadura`, `germinacao`, `estufa`, `plantio`, `pos_plantio` (rótulos em `frontend/src/constants/etapas.js`).

### `POST /api/arvore/{arvore_id}/historico`

Adiciona um evento/foto de acompanhamento. `multipart/form-data`.

**Campos:** `etapa` (obrigatório); `comentario`, `foto` (arquivo), `altura` (float), `data_evento` (date) — todos opcionais.
**Header obrigatório:** `x-usuario-id` — qualquer usuário autenticado (`user` ou `admin`) pode adicionar, sem checagem de dono.

**Resposta (200):**
```json
{ "mensagem": "Dados de acompanhamento adicionados", "dados": { "...": "registro inserido" } }
```

---

## Consentimento de imagem

Como o projeto publica nome e foto de crianças sem exigir login, o cadastro de uma árvore não implica consentimento automático — um admin precisa confirmar manualmente (ver [`plano-qualidade.md`](plano-qualidade.md) para o contexto de por que isso existe).

### `POST /api/admin/confirmar-consentimento/{arvore_id}`

**Somente admin** (`x-usuario-id` + `role == "admin"`, senão **403**). Marca `consentimento_imagem = true` e `data_consentimento = hoje`. **404** se a árvore não existe.

```json
{ "mensagem": "Consentimento realizado", "dados_novos": [ { "...": "linha atualizada" } ] }
```

### `GET /api/admin/listar-consentimento`

**Somente admin.** Query param **obrigatório**: `todos` (bool) — se `true`, retorna todas as árvores; se `false`, retorna só as que ainda **não** têm `consentimento_imagem = true` (pendentes de confirmação).

```json
{ "mensagem": "Sucesso", "dados": [ { "...": "árvore" } ] }
```

---

## Auth

### `POST /api/auth/login`

Login por e-mail/senha. Usa um client Supabase **descartável** (`novo_client_autenticacao()`), nunca o singleton `supabase` — ver [`arquitetura.md`](arquitetura.md).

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

O frontend usa apenas `dados_usuario` (guarda em `localStorage` e envia como `x-usuario-id` daí em diante); `session` está disponível na resposta mas não é usado atualmente para chamadas autenticadas. `role` cai em `"user"` por padrão se não houver linha em `perfis` para o usuário.

**Erro (401):** qualquer falha (credenciais inválidas ou outra exceção) retorna uma mensagem genérica de e-mail/senha incorretos — os detalhes reais da exceção não são expostos ao cliente.

### `POST /api/auth/login/temporario`

Login alternativo para responsáveis com **token temporário** (sem conta/senha) — ver seção [Acesso temporário](#acesso-temporário-responsável-sem-login) abaixo.

**Query param obrigatório:** `token` (string, formato `{uuid}#{chave}`) — **não é body/JSON**, é query string: `POST /api/auth/login/temporario?token=8f14e...%23a1b2c3d4`.

**Resposta (200):**
```json
{ "status": "sucesso", "id_responsavel": 5 }
```

**Erros:** `401` token inválido/expirado ou chave incorreta; `404` responsável não encontrado para o token.

---

## Admin / Usuários

### `POST /api/admin/usuarios`

Cadastra um novo usuário (conta de login). **Somente admin** (403 senão).

**Body (JSON):**
```json
{
  "email": "...", "password": "...", "role": "user",
  "nome": "...", "sobrenome": "...",
  "monitor": { "cod_identificacao": "...", "arvore_ids": [1,2], "associar_existente_id": null },
  "responsavel": { "cod_identificacao": "...", "arvore_ids": [3], "associar_existente_id": null }
}
```
- `role` opcional, default `"user"`; se `"admin"`, o backend também atualiza `perfis.role` do novo usuário.
- `monitor`/`responsavel` são opcionais. Cada um aceita **um dos dois caminhos**: `associar_existente_id` (vincula uma linha já existente em `monitores`/`responsaveis` a este novo usuário) OU cria uma linha nova com `nome` (reaproveita o `nome` do usuário) + `cod_identificacao`, e vincula as árvores de `arvore_ids` (`id_monitor`/`id_responsavel_legal`) — **sobrescreve incondicionalmente**, sem checar se a árvore já tinha outro monitor/responsável.
- Falhas ao vincular monitor/responsável **não derrubam a criação do usuário** — viram strings em `avisos` na resposta.

**Resposta (200):**
```json
{ "mensagem": "Usuário novo@email.com cadastrado com sucesso!", "id": "uuid-do-novo-usuario", "avisos": [] }
```

### `GET /api/admin/usuarios`

Lista todos os usuários (Supabase Auth, via `auth.admin.list_users()`). **Somente admin.**

```json
{ "status": "sucesso", "dados": { "...": "resposta bruta do SDK, não paginada explicitamente" } }
```

### `POST /api/admin/usuarios/{usuario_id}/vinculos`

Edita os vínculos de monitor/responsável legal de um usuário já existente. **Somente admin.**

**Body (JSON):**
```json
{
  "monitor": { "nome": "...", "cod_identificacao": "...", "arvore_ids": [1,2], "associar_existente_id": null },
  "responsavel": { "nome": "...", "cod_identificacao": "...", "arvore_ids": [3], "associar_existente_id": null }
}
```
- Se o usuário já tem uma linha em `monitores`/`responsaveis`: atualiza `nome`/`cod_identificacao` e **sincroniza** a lista de árvores vinculadas com `arvore_ids` — desvincula (`id_monitor = NULL`) árvores que saíram da lista, vincula as que entraram **só se ainda não tiverem monitor** (senão soma um aviso, sem sobrescrever o vínculo de outro monitor).
- Se não tem linha ainda: mesmo padrão de `associar_existente_id`-ou-criar-nova de `cadastrar_usuario`.
- Response sempre `200` se não houver exceção não tratada (a rota não levanta erro de negócio, só devolve avisos).

```json
{ "status": "sucesso", "avisos": [] }
```

### `GET /api/{usuario_id}/dados`

Busca metadados (nome/sobrenome/email) de um usuário pelo ID, via `auth.admin.get_user_by_id`. **Header `x-usuario-id` obrigatório, mas sem checagem de role** — qualquer chamador autenticado pode consultar dados de qualquer `usuario_id`. Note o path **não** está sob `/api/admin/` nem `/api/usuarios/`.

```json
{ "email": "...", "nome": "...", "sobrenome": "..." }
```

---

## Monitores

Pessoa responsável por acompanhar tecnicamente uma árvore (ex.: educador, técnico do projeto) — distinta do "responsável legal" (guardião/família).

### `GET /api/monitores`

**Header `x-usuario-id` sempre obrigatório.** Admin só é exigido quando `disponivel=true` é passado (senão, 403); sem esse filtro, qualquer chamador com header pode listar.

**Query param opcional:** `disponivel` (bool) — só monitores com `user_id IS NULL` (ainda não vinculados a uma conta de login).

```json
{ "status": "sucesso", "dados": [ { "id": 3, "nome": "...", "cod_identificacao": "...", "user_id": null, "created_at": "..." } ] }
```

### `POST /api/monitores`

Cadastra um monitor. **Rota totalmente pública, sem header nenhum.**

**Form:** `nome` (obrigatório); `cod_identificacao`, `arvore_id` (opcionais). Se `arvore_id` vier, valida que a árvore existe (404 senão) e vincula `arvores.id_monitor` a esse novo monitor (sobrescreve incondicionalmente).

```json
{ "status": "sucesso", "mensagem": "Monitor adicionado ao banco", "dados": { "...": "linha inserida" } }
```

---

## Responsáveis

Guardião legal da criança — quem tem acesso via [token temporário](#acesso-temporário-responsável-sem-login) quando não tem conta.

### `GET /api/responsaveis`

**Header `x-usuario-id` sempre obrigatório.** Admin exigido só para `disponivel=true` ou `sem_token=true`; sem nenhum filtro, qualquer chamador com header lista todos.

**Query params opcionais:** `disponivel` (bool, `user_id IS NULL`), `sem_token` (bool, `id_token IS NULL` — responsáveis que ainda não têm token gerado).

```json
{ "status": "sucesso", "dados": [ { "id": 5, "nome": "...", "cod_identificacao": "...", "user_id": null, "id_token": null, "created_at": "..." } ] }
```

### `POST /api/responsaveis`

Cadastra um responsável. **Rota totalmente pública, sem header nenhum** — mesmo padrão de `POST /api/monitores`, mas grava em `arvores.id_responsavel_legal`.

```json
{ "status": "sucesso", "mensagem": "Responsável adicionado ao banco", "dados": { "...": "linha inserida" } }
```

---

## Acesso temporário (responsável sem login)

Mecanismo alternativo para guardiões que não têm conta: um admin gera um **token de uso** (`{uuid}#{chave}`) vinculado a um responsável; o responsável cola esse token numa tela pública (`/acesso-temporario` no frontend) e recebe acesso só às árvores vinculadas a ele, sem senha. O token expira (`tokens_temporarios.expires_at`, default 7 dias) e é purgado automaticamente por um job `pg_cron` a cada 5 minutos (ver [`banco-de-dados.md`](banco-de-dados.md)).

### `POST /api/admin/token`

Gera um token temporário para um responsável. **Somente admin.**

**Form:** `id_responsavel` (obrigatório, int); `id_arvore` (opcional, int — validado se presente, mas **não é persistido em lugar nenhum**, é só uma checagem de existência sem efeito posterior).

Fluxo: gera uma `chave_verificacao` aleatória (`utils/key.py`, 16 chars hex), insere em `tokens_temporarios` (que tem `id_uuid`/`expires_at` com default no banco), e atualiza `responsaveis.id_token` para apontar pra esse token.

**Resposta (200):**
```json
{
  "status": "sucesso",
  "mensagem": "Token gerado",
  "id_responsavel": "5",
  "token_temporario": "8f14e45f-ceea-467e-9a...#a1b2c3d4e5f6a7b8",
  "expira_em": "19-7-2026-14:30"
}
```
`token_temporario` é exatamente o valor que o responsável cola em `/api/auth/login/temporario`.

**Erros:** `404` responsável inválido; `500` se `id_arvore` for informado mas não existir (não é `404`, é o status atual — nem sempre correto, mas é o comportamento real).

### `POST /api/auth/login/temporario`

Ver seção [Auth](#auth) acima — é a rota que consome esse token.

---

## Galeria (fotos gerais)

Fotos que não são vinculadas ao histórico de uma árvore específica — podem ser soltas ou associadas a uma ou mais árvores via a tabela de junção `galeria_fotos_arvore`.

### `GET /api/admin/galeria`

Lista todas as fotos da galeria (visão administrativa). **Somente admin.**

**Query param opcional:** `cadastrado_por` (UUID). Ordenado por `created_at desc`.

```json
{ "status": "sucesso", "quantidade": 3, "fotos": [ { "...": "..." } ] }
```

### `POST /api/galeria`

Sobe uma foto para a galeria geral. `multipart/form-data`.

**Campos:** `foto` (arquivo, obrigatório); `legenda` (opcional); `arvore_ids` (opcional, lista de int — associa a foto a uma ou mais árvores).
**Header obrigatório:** `x-usuario-id` — qualquer usuário autenticado, sem checagem de role.

Fluxo: comprime e sobe pro bucket `fotos-publicas`, insere em `galeria_fotos`, e para cada id em `arvore_ids` insere uma linha em `galeria_fotos_arvore` (uma foto pode pertencer a várias árvores). Cada vínculo tem seu próprio try/except — falhar numa árvore vira aviso, não derruba o upload.

```json
{
  "mensagem": "Foto adicionada",
  "dados": { "...": "linha inserida em galeria_fotos" },
  "performance_imagem": { "nome_arquivo": "...", "tamanho_original_kb": 0, "tamanho_comprimido_kb": 0, "reducao_percentual": "0%" },
  "avisos": []
}
```

### `GET /api/galeria`

Lista fotos da galeria. **Header `x-usuario-id` opcional.**

**Query param opcional:** `arvore_id` (int).

Prioridade: se `x-usuario-id` vier, filtra por `cadastrado_por` (fotos que esse usuário subiu); senão, se `arvore_id` vier, busca via `galeria_fotos_arvore` todas as fotos vinculadas àquela árvore; se **nenhum dos dois** vier, **422** (`"Informe x_usuario_id ou arvore_id."`). Uma árvore sem foto nenhuma retorna lista vazia normalmente (não é erro).

```json
{ "status": "sucesso", "quantidade": 2, "fotos": [ { "...": "..." } ] }
```

---

## Blog / Posts

### `POST /api/posts`

Publica um post. **Somente admin.**

**Body (JSON):** `titulo` (obrigatório), `texto` (obrigatório), `imagens` (opcional, lista de **URLs** já hospedadas — não upload de arquivo; só as duas primeiras são salvas, o resto é descartado silenciosamente).

```json
{ "mensagem": "Post publicado", "dados": { "...": "linha inserida em posts" } }
```

### `GET /api/posts`

Lista posts paginados. Pública.

**Query param opcional:** `pagina` (int, default `1`). Tamanho de página fixo: 5.

```json
{ "status": "sucesso", "posts": [ { "...": "..." } ], "total": 12, "pagina": 1, "total_paginas": 3 }
```

### `GET /api/posts/{post_id}/imagens`

Lista as imagens de um post. Pública.

```json
{ "status": "sucesso", "imagens": [ { "id": 1, "post_id": 4, "img_url": "https://..." } ] }
```

### `POST /api/posts/{post_id}/apagar`

Apaga um post. **Somente admin.**

```json
{ "status": "Post 4 apagado" }
```

### `POST /api/posts/{post_id}/editar`

Edita `texto`/`titulo` de um post (não edita imagens). **Somente admin.**

**Body (JSON):** `titulo`, `texto` (ambos obrigatórios).

```json
{ "status": "Post 4 editado" }
```

---

## Padrões de autorização (resumo)

| Padrão | Rotas |
|---|---|
| Público, sem header nenhum | `GET /`, `GET /api/health`, `GET/POST /api/arvores`, `GET /api/arvore/{id}`, `GET/POST /api/arvore/{id}/historico`, `POST /api/auth/login`, `POST /api/auth/login/temporario`, `POST /api/monitores`, `POST /api/responsaveis`, `GET /api/posts`, `GET /api/posts/{id}/imagens` |
| Header opcional, não obrigatório | `POST /api/arvores` (`x-usuario-id` só grava `cadastrado_por` se vier), `GET /api/galeria` (`x-usuario-id` OU `arvore_id`) |
| Header obrigatório, sem checagem de `role` | `POST /api/arvore/{id}/historico`, `POST /api/galeria`, `GET /api/{usuario_id}/dados`, `GET /api/monitores`/`GET /api/responsaveis` (exceto com os filtros admin-only) |
| Header obrigatório + dono-ou-admin | `POST /api/arvore/{id}/editar` |
| Header obrigatório + admin (`perfis.role == "admin"`, senão 403) | `POST/GET /api/admin/usuarios`, `POST /api/admin/usuarios/{id}/vinculos`, `GET /api/admin/galeria`, `POST/apagar/editar /api/posts...`, `POST /api/admin/token`, `POST /api/admin/confirmar-consentimento/{id}`, `GET /api/admin/listar-consentimento`, e `GET /api/monitores`/`GET /api/responsaveis` quando os filtros `disponivel`/`sem_token` são usados |

**Nenhuma rota verifica um JWT/Bearer real** — `x-usuario-id` é sempre uma string enviada pelo cliente e usada diretamente como ID de busca. Ver [`arquitetura.md`](arquitetura.md) para a discussão desse modelo de confiança.

## Erros

Praticamente todas as rotas capturam exceções genéricas e retornam **500** com `{ "detail": "Erro ... : <mensagem>" }`. Exceções explícitas usadas no código:
- `403` — ação administrativa (ou dono-ou-admin) sem permissão.
- `404` — recurso referenciado não existe (árvore, responsável, etc. — mas não em todas as rotas que poderiam ter esse caso, ver notas específicas acima).
- `401` — login (senha/e-mail incorretos) ou token temporário inválido/expirado.
- `422` — corpo/headers obrigatórios ausentes (validação automática do FastAPI/Pydantic), ou o caso explícito de `GET /api/galeria` sem `x_usuario_id` nem `arvore_id`.

## CORS

`allow_origins=["*"]`, `allow_credentials=False`, `allow_methods=["*"]`, `allow_headers=["*"]` — liberado para qualquer origem, coerente com o fato de não usar cookies (autenticação é via header explícito, não sessão de navegador).

## Storage (Supabase)

| Bucket | Alimentado por | Conteúdo |
|---|---|---|
| `fotos-arvores` | `POST /api/arvores`, `POST /api/arvore/{id}/editar`, `POST /api/arvore/{id}/historico` | Fotos de árvore (plantio + acompanhamento), comprimidas em JPEG |
| `qrcodes` | `POST /api/arvores` (logo após o insert) | QR code gerado apontando para a página pública da árvore |
| `fotos-publicas` | `POST /api/galeria` | Fotos da galeria geral, comprimidas em JPEG |

Todos os buckets precisam estar configurados como **públicos** no Supabase — o backend chama `.get_public_url(...)` logo após o upload e grava essa URL diretamente no banco.
