# Florescer do Amanhã

> "Quem planta pertencimento hoje, fortalece o futuro das próximas gerações."

Sistema de acompanhamento do plantio de árvores do **Projeto Florescer do Amanhã — Semeando cuidado, meio ambiente e cidadania**. Cada árvore cadastrada é vinculada a uma criança guardiã, sua escola e comunidade, e ganha uma linha do tempo de fotos que registra sua evolução desde o dia do plantio.

## Sobre o projeto

Cada planta registrada representa muito mais do que uma vida em desenvolvimento: simboliza uma história de cuidado, pertencimento e compromisso com o futuro. No Florescer do Amanhã, cada semente é identificada desde o momento da semeadura, permitindo acompanhar sua trajetória — da germinação nas estufas ao plantio definitivo — de forma cronológica e transparente.

Esse registro fortalece o vínculo entre a criança, sua família, a escola e a comunidade, transformando o crescimento de cada planta em uma experiência educativa, afetiva e ambiental. O Florescer do Amanhã é um movimento que une educação, família, comunidade e sustentabilidade para formar cidadãos conscientes, promovendo o cuidado com a vida, o fortalecimento dos vínculos sociais e a construção de um futuro mais humano, solidário e ambientalmente responsável.

O texto institucional completo está em [`docs/sobre-o-projeto.md`](docs/sobre-o-projeto.md) e também é exibido na página **Sobre o projeto** da aplicação.

## Funcionalidades

- **Listagem pública** de todas as árvores cadastradas — acessível sem login.
- **Linha do tempo** de cada árvore: foto do dia do plantio + fotos de acompanhamento datadas, com visualização ampliada em lightbox.
- **Cadastro de árvores** e de **fotos de acompanhamento** para usuários autenticados.
- **Dois papéis de acesso**:
  - `user` — cadastra árvores e acompanha as que já cadastrou.
  - `admin` — cadastra novos usuários e visualiza todas as árvores do sistema.

## Stack

| Camada              | Tecnologia                                               |
| ------------------- | --------------------------------------------------------- |
| Frontend            | React 19 · Vite · Tailwind CSS v4 · React Router · Axios   |
| Backend             | FastAPI (Python) · Uvicorn                                 |
| Banco / Auth / Storage | Supabase (Postgres, Auth, Storage)                      |
| Testes              | pytest (backend) · Vitest + Testing Library (frontend)     |
| Deploy              | Docker (multi-stage) — ver `docker-compose.yml`             |

## Estrutura do projeto

```
projeto-florescer/
├── backend/                 # API FastAPI
│   ├── app/                   # main.py, database.py, schemas/, utils/
│   └── tests/                  # suíte pytest
├── frontend/                # SPA React (Vite)
│   ├── src/                   # components/, pages/, context/, services/
│   └── tests/                  # suíte Vitest
├── supabase/migrations/     # migrations SQL
├── extras/sobre-projeto/    # conteúdo institucional
└── docker-compose.yml       # orquestração local (backend + frontend)
```

## Como rodar localmente

### Pré-requisitos

- Node.js 20+ e npm
- Python 3.11+ (ou use o Docker, que já cuida disso)
- Um projeto no [Supabase](https://supabase.com) (URL + chaves de API)

### Variáveis de ambiente

Crie um `.env` na raiz do projeto:

```
SUPABASE_URL=
SUPABASE_KEY=
SUPABASE_PUB_KEY=
```

E um `frontend/.env`:

```
VITE_API_URL=http://localhost:8000
```

### Backend

```bash
cd backend
pip install -r requirements-dev.txt
uvicorn app.main:app --port 8000 --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Com Docker (backend + frontend juntos, com hot-reload)

```bash
docker compose up
```

## Testes

```bash
# backend (a partir de backend/)
pytest

# frontend (a partir de frontend/)
npm test
```

## Fluxo de branches

- **`main`** — branch estável. Só recebe merge quando há uma versão testável/pronta pra ir ao ar, não a cada mudança.
- **`homolog`** — branch de homologação, onde o trabalho é integrado e testado. O desenvolvimento do dia a dia acontece aqui (direto ou via branches de feature que voltam pra ela); só quando `homolog` atinge uma versão testável ela é mesclada em `main` de uma vez.

## Documentação

Documentação técnica completa em [`docs/`](docs/):

- [`docs/structure.md`](docs/structure.md) — estrutura de pastas do repositório
- [`docs/arquitetura.md`](docs/arquitetura.md) — stack, decisões de arquitetura e o modelo de autenticação
- [`docs/api.md`](docs/api.md) — referência de todas as rotas do backend
- [`docs/banco-de-dados.md`](docs/banco-de-dados.md) — tabelas, migrations e storage do Supabase
- [`docs/testes.md`](docs/testes.md) — como rodar e como as suítes de teste são organizadas
- [`docs/deploy.md`](docs/deploy.md) — Docker/Colima localmente e notas de deploy
- [`docs/sobre-o-projeto.md`](docs/sobre-o-projeto.md) — texto institucional completo
- [`docs/plano-qualidade.md`](docs/plano-qualidade.md) — checklist de Page Quality (Google Search Quality Rater Guidelines)

## Licença

Este projeto está sob a licença MIT — veja [LICENSE](LICENSE) para mais detalhes.
