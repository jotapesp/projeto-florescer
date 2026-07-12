# Banco de dados (Supabase)

Projeto hospedado no Supabase (Postgres gerenciado + Auth + Storage). Não há Postgres local — todo desenvolvimento (inclusive testes manuais) conversa com o projeto remoto. Os testes automatizados **não** tocam o banco real (ver [`testes.md`](testes.md)).

## Tabelas

### `arvores`

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `especie` | `VARCHAR(255)` | obrigatório |
| `nome_crianca` | `VARCHAR(255)` | obrigatório — nome da criança guardiã |
| `escola` | `VARCHAR(255)` | obrigatório |
| `comunidade` | `VARCHAR(255)` | opcional |
| `data_plantio` | `DATE` | default `CURRENT_DATE`; **não é mais `NOT NULL`** (removido para permitir árvores ainda na fase de semeadura sem data de plantio definida) — mas o `DEFAULT` continua ativo, então uma inserção que omite o campo ainda recebe a data de hoje, não `NULL` |
| `url_foto_inicial` | `TEXT` | foto do dia do plantio, armazenada no Storage |
| `url_qrcode` | `TEXT` | QR code gerado após o cadastro, apontando para a página pública da árvore |
| `nome_cientifico` | `TEXT` | opcional |
| `turma` | `TEXT` | opcional |
| `local_destino` | `TEXT` | opcional — onde a árvore foi/será plantada |
| `data_semeadura` | `DATE` | opcional |
| `latitude` / `longitude` | `DOUBLE PRECISION` | opcionais — coordenadas simples (sem tipo geográfico/PostGIS) |
| `id_aluno` / `id_comunidade` / `id_escola` | `TEXT` | opcionais, texto livre — códigos de identificação vindos de planilhas legadas, **não são FK** e coexistem com as colunas `escola`/`comunidade` (que são o nome de exibição) |
| `condicao_inicial` | `ENUM cond_inicial` | valores: `semeada_pelo_aluno`, `adotada_no_tubete`, `adotada_na_germinacao`, `adotada_na_muda` |
| `id_monitor` | `BIGINT` | FK → `monitores(id)`, nullable |
| `id_responsavel_legal` | `BIGINT` | FK → `responsaveis(id)`, nullable |
| `consentimento_imagem` | `BOOLEAN` | default `false` — confirmado manualmente por um admin, ver [`api.md`](api.md#consentimento-de-imagem) |
| `data_consentimento` | `DATE` | opcional |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |
| `cadastrado_por` | `UUID` | FK → `auth.users(id)`, nullable |

### `historico_arvore`

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `arvore_id` | `BIGINT` | FK → `arvores(id)`, **`ON DELETE CASCADE`** |
| `url_foto` | `TEXT` | foto de acompanhamento, opcional |
| `comentario` | `TEXT` | opcional, texto livre |
| `altura_cm` | `NUMERIC(6,2)` | opcional |
| `etapa` | `ENUM stage` | valores: `semeadura`, `germinacao`, `estufa`, `plantio`, `pos_plantio` |
| `data_evento` | `DATE` | opcional — data em que o evento ocorreu (distinta de `data_atualizacao`, que é quando foi registrado) |
| `registrado_por` | `UUID` | FK → `auth.users(id)`, nullable |
| `data_atualizacao` | `TIMESTAMPTZ` | default `NOW()` |

### `monitores`

Pessoa que acompanha tecnicamente uma árvore (papel distinto do responsável legal/guardião).

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `nome` | `VARCHAR(255)` | obrigatório |
| `cod_identificacao` | `TEXT` | opcional |
| `user_id` | `UUID` | FK → `auth.users(id)`, **`ON DELETE SET NULL`**, nullable — cadastro do monitor é independente de ter conta de login |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |

Referenciada por `arvores.id_monitor`.

### `responsaveis`

Guardião legal da criança — quem acessa via [token temporário](#tokens_temporarios) quando não tem conta.

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `nome` | `VARCHAR(255)` | obrigatório |
| `cod_identificacao` | `TEXT` | opcional |
| `user_id` | `UUID` | FK → `auth.users(id)`, **`ON DELETE SET NULL`**, nullable |
| `id_token` | `BIGINT` | FK → `tokens_temporarios(id)`, **`ON DELETE SET NULL`**, nullable |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |

Referenciada por `arvores.id_responsavel_legal`.

### `tokens_temporarios`

Token de acesso temporário para um responsável sem login. Ver [`api.md`](api.md#acesso-temporário-responsável-sem-login).

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `id_uuid` | `UUID` | `NOT NULL`, default `gen_random_uuid()` — a parte pública do token (`{id_uuid}#{chave_verificacao}`) |
| `chave_verificacao` | `VARCHAR(16)` | `NOT NULL` — gerada por `utils/key.py::random_key()` |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL`, default `NOW() + INTERVAL '7 days'` |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |

**Purga automática:** um job `pg_cron` chamado `limpar-tokens-expirados` roda a cada 5 minutos (`*/5 * * * *`) e apaga toda linha com `expires_at < NOW()`. Como `responsaveis.id_token` é `ON DELETE SET NULL`, isso apenas zera o vínculo do responsável (ele volta a aparecer em `sem_token=true`), sem apagar o responsável em si.

### `galeria_fotos`

Fotos gerais (não vinculadas ao histórico de uma árvore específica), armazenadas no bucket `fotos-publicas`.

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `url_foto` | `TEXT` | `NOT NULL` |
| `legenda` | `TEXT` | opcional |
| `publicado` | `BOOLEAN` | `NOT NULL`, default `false` |
| `cadastrado_por` | `UUID` | FK → `auth.users(id)`, nullable |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |

### `galeria_fotos_arvore`

Tabela de junção **many-to-many**: uma foto da galeria pode estar associada a várias árvores (ex.: foto de turma com vários guardiões), e uma árvore pode ter várias fotos associadas.

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `id_arvore` | `BIGINT` | `NOT NULL`, FK → `arvores(id)`, **`ON DELETE CASCADE`** |
| `id_galeria_fotos` | `BIGINT` | `NOT NULL`, FK → `galeria_fotos(id)`, **`ON DELETE CASCADE`** |
| — | — | `UNIQUE (id_arvore, id_galeria_fotos)` — evita vincular a mesma foto duas vezes à mesma árvore |

### `posts` / `img_posts`

Blog institucional, exibido na `Home`.

**`posts`:**

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `autor` | `UUID` | FK → `auth.users(id)`, nullable |
| `titulo` | `TEXT` | opcional |
| `texto` | `TEXT` | `NOT NULL` |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |

**`img_posts`:**

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `post_id` | `BIGINT` | FK → `posts(id)`, **`ON DELETE CASCADE`** |
| `img_url` | `TEXT` | `NOT NULL` — URL de uma foto já hospedada (não upload direto nesta tabela) |

Um post guarda no máximo 2 imagens (truncado no backend, ver [`api.md`](api.md#post-apiposts)).

### `perfis`

Referenciada extensivamente em `backend/app/main.py` (colunas usadas: `id`, `role`), mas **não existe migration versionada para ela** neste repositório — confirmado que nenhum dos 13 arquivos em `supabase/migrations/` cria, altera ou referencia essa tabela. Ela existe só no banco remoto, criada fora do fluxo de migrations rastreadas (provavelmente via trigger no `auth.users` ou diretamente no dashboard do Supabase). Antes de assumir seu schema, confirme direto no banco.

## Extensões e jobs agendados

- **`pg_cron`** — habilitada para dar suporte ao job `limpar-tokens-expirados` (ver acima). É a única extensão habilitada explicitamente por uma migration.
- **`gen_random_uuid()`** é usado como default em `tokens_temporarios.id_uuid`, mas nenhuma migration habilita `pgcrypto` explicitamente — no Postgres 17 (versão configurada em `supabase/config.toml`), essa função já está disponível nativamente, então não é necessariamente uma lacuna, só algo a confirmar se o schema for portado para outro ambiente.
- Não há índices explícitos além dos implícitos de PK/UNIQUE, nem triggers ou funções PL/pgSQL customizadas em nenhuma migration.

## Storage

| Bucket | Alimentado por | Conteúdo |
|---|---|---|
| `fotos-arvores` | Cadastro/edição de árvore, histórico de acompanhamento | Fotos comprimidas em JPEG |
| `qrcodes` | Cadastro de árvore (logo após o insert) | QR code apontando para a página pública da árvore |
| `fotos-publicas` | Upload na galeria geral | Fotos comprimidas em JPEG |

Todos os buckets são públicos — o backend grava a URL pública (`get_public_url`) diretamente nas tabelas.

## Migrations

```
supabase/migrations/
├── 20260707194626_create_initial_tables.sql                              # arvores + historico_arvore
├── 20260708120000_add_cadastrado_por.sql                                 # arvores.cadastrado_por (FK auth.users)
├── 20260709173057_create_table_galeria_fotos.sql                        # galeria_fotos
├── 20260709203818_create_table_posts.sql                                 # posts + img_posts
├── 20260710130612_add_qrcode_arvores_table.sql                          # arvores.url_qrcode
├── 20260710164159_add_titulo_column_posts_table.sql                    # posts.titulo
├── 20260710171816_add_important_tracking_columns_arvores_table.sql     # nome_cientifico/turma/local_destino/data_semeadura/latitude/longitude; data_plantio deixa de ser NOT NULL
├── 20260710173237_alter_historico_arvore_table_to_support_more_data.sql # ENUM stage; altura_cm/registrado_por/etapa
├── 20260710193515_alter_historico_arvore_table_support_event_date.sql  # historico_arvore.data_evento
├── 20260711134351_alter_arvores_table_create_resposaveis_table.sql     # ENUM cond_inicial; monitores + responsaveis; id_aluno/id_comunidade/id_escola/condicao_inicial/id_monitor/id_responsavel_legal
├── 20260711151214_add_consenting_bool_to_arvores_table.sql              # arvores.consentimento_imagem/data_consentimento
├── 20260712141646_create_tokens_temporarios_table.sql                   # tokens_temporarios; responsaveis.id_token; pg_cron + job de limpeza
└── 20260712184406_alter_galeria_foto_table_support_arvore_id.sql       # galeria_fotos_arvore (junção many-to-many)
```

Nenhuma migration jamais renomeia ou apaga uma tabela/coluna — o schema final é sempre a união cumulativa de todos os `CREATE`/`ALTER` acima, nessa ordem.

Aplicar/checar:
```bash
supabase migration list   # compara local vs. remoto
supabase db push          # aplica migrations pendentes no projeto remoto
```

`supabase db push` fala diretamente com o banco de produção/dev remoto — não há ambiente local para testar migrations antes.
