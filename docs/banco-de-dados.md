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
| `data_plantio` | `DATE` | default `CURRENT_DATE` |
| `url_foto_inicial` | `TEXT` | foto do dia do plantio, armazenada no Storage |
| `created_at` | `TIMESTAMPTZ` | default `NOW()` |
| `cadastrado_por` | `UUID` | FK → `auth.users(id)`, nullable — adicionada na migration `20260708120000` |

### `historico_arvore`

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | `BIGINT IDENTITY` | PK |
| `arvore_id` | `BIGINT` | FK → `arvores(id)`, `ON DELETE CASCADE` |
| `url_foto` | `TEXT` | foto de acompanhamento |
| `comentario` | `TEXT` | opcional, texto livre |
| `data_atualizacao` | `TIMESTAMPTZ` | default `NOW()` |

### `perfis`

Referenciada extensivamente em `backend/app/main.py` (colunas usadas: `id`, `role`), mas **não existe migration versionada para ela** neste repositório — foi criada fora do fluxo de migrations rastreadas (provavelmente via trigger no `auth.users` ou diretamente no dashboard do Supabase). Antes de assumir seu schema, confirme direto no banco.

## Storage

Bucket **`fotos-arvores`** (público) — recebe tanto a foto inicial do plantio quanto as fotos de histórico, já comprimidas pelo backend (`utils/image_helper.py`) antes do upload.

## Migrations

```
supabase/migrations/
├── 20260707194626_create_initial_tables.sql   # arvores + historico_arvore
└── 20260708120000_add_cadastrado_por.sql      # arvores.cadastrado_por (FK auth.users)
```

Aplicar/checar:
```bash
supabase migration list   # compara local vs. remoto
supabase db push          # aplica migrations pendentes no projeto remoto
```

`supabase db push` fala diretamente com o banco de produção/dev remoto — não há ambiente local para testar migrations antes.
