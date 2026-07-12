# Florescer do Amanhã

> "Quem planta pertencimento hoje, fortalece o futuro das próximas gerações."

Sistema de acompanhamento do plantio de árvores do **Projeto Florescer do Amanhã — Semeando cuidado, meio ambiente e cidadania**. Cada árvore cadastrada é vinculada a uma criança guardiã, sua escola e comunidade, e ganha uma linha do tempo de fotos que registra sua evolução desde a semeadura até o plantio definitivo.

## Sobre o projeto

Cada planta registrada representa muito mais do que uma vida em desenvolvimento: simboliza uma história de cuidado, pertencimento e compromisso com o futuro. No Florescer do Amanhã, cada semente é identificada desde o momento da semeadura, permitindo acompanhar sua trajetória — da germinação nas estufas ao plantio definitivo — de forma cronológica e transparente.

Esse registro fortalece o vínculo entre a criança, sua família, a escola e a comunidade, transformando o crescimento de cada planta em uma experiência educativa, afetiva e ambiental. O Florescer do Amanhã é um movimento que une educação, família, comunidade e sustentabilidade para formar cidadãos conscientes, promovendo o cuidado com a vida, o fortalecimento dos vínculos sociais e a construção de um futuro mais humano, solidário e ambientalmente responsável.

O texto institucional completo está em [`docs/sobre-o-projeto.md`](docs/sobre-o-projeto.md) e também é exibido na página **Sobre o projeto** da aplicação.

## Funcionalidades

- **Listagem pública** de todas as árvores cadastradas — acessível sem login, com mapa (Leaflet) mostrando a localização de cada uma.
- **Linha do tempo** de cada árvore: evento inicial (semeadura/plantio) + histórico de acompanhamento (etapa, altura, foto, comentário), com visualização ampliada em lightbox e detalhe de cada marco.
- **QR code** gerado automaticamente no cadastro, apontando para a página pública da árvore — pensado para etiquetar a árvore fisicamente.
- **Cadastro e edição de árvores** e de **fotos de acompanhamento** para usuários autenticados; correção manual de localização com pino arrastável no mapa.
- **Monitores e responsáveis legais**: cada árvore pode ser vinculada a um monitor (acompanhamento técnico) e a um responsável legal (guardião/família), com ou sem conta de login.
- **Acesso temporário por token** — um responsável sem conta pode acompanhar as árvores da sua família com um código de acesso gerado por um admin (`{uuid}#{chave}`), sem precisar de senha; o token expira sozinho.
- **Galeria de fotos gerais**, podendo ser associadas a uma ou mais árvores, e um **blog** institucional com posts e imagens.
- **Confirmação de consentimento de imagem** por um admin, já que nomes e fotos de crianças são publicados sem exigir login.
- **Três níveis de acesso**:
  - `user` — cadastra árvores e acompanha as que já cadastrou (ou às quais está vinculado como monitor/responsável).
  - `admin` — cadastra novos usuários, vincula monitores/responsáveis, gera tokens de acesso temporário, gerencia o blog e confirma consentimento; visualiza todas as árvores do sistema.
  - **responsável via token temporário** — sem conta, acompanha só as árvores vinculadas a ele.

## Stack

| Camada              | Tecnologia                                               |
| ------------------- | --------------------------------------------------------- |
| Frontend            | React 19 · Vite · Tailwind CSS v4 · React Router · Axios · react-leaflet |
| Backend             | FastAPI (Python) · Uvicorn · Pillow (compressão de imagem) · qrcode      |
| Banco / Auth / Storage | Supabase (Postgres, Auth, Storage, pg_cron)             |
| Testes              | pytest (backend) · Vitest + Testing Library (frontend)     |
| Deploy              | Docker (multi-stage) — ver `docker-compose.yml`             |

## Estrutura do projeto

```
projeto-florescer/
├── backend/                 # API FastAPI
│   ├── app/                   # main.py, database.py, schemas/ (users, blog), utils/ (image, key, qrcode)
│   └── tests/                  # suíte pytest
├── frontend/                # SPA React (Vite)
│   ├── src/                   # components/, pages/, context/, services/, utils/, constants/, hooks/
│   └── tests/                  # suíte Vitest
├── supabase/migrations/     # migrations SQL
├── extras/sobre-projeto/    # conteúdo institucional
└── docker-compose.yml       # orquestração local (backend + frontend)
```

Ver [`docs/structure.md`](docs/structure.md) para o inventário completo de páginas e componentes.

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
FRONTEND_URL=http://localhost:5173
```

`FRONTEND_URL` é usada pelo backend para montar a URL codificada no QR code de cada árvore (`{FRONTEND_URL}/arvore/{id}`).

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
