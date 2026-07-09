# Deploy e ambiente local com Docker

## Rodando localmente sem Docker

Ver [`README.md`](../README.md#como-rodar-localmente) — resumo: backend com `uvicorn` (venv próprio), frontend com `npm run dev`.

## Rodando localmente com Docker

O runtime usado neste projeto é o **Colima** (VM Linux leve via Lima), não o Docker Desktop — não há app gráfico, só os binários `docker`/`docker compose` de linha de comando.

```bash
colima start                # inicia a VM/daemon — uma vez por boot, não uma vez por comando
colima status                # confere se já está rodando

docker compose up            # backend (:8000, uvicorn --reload) + frontend (:5173, vite dev, hot-reload)
docker compose up -d          # mesma coisa, em background
docker compose logs -f         # acompanha os logs dos dois serviços
docker compose down            # para e remove os containers (as imagens continuam em cache)

docker compose up --build      # só necessário depois de mudar package.json/requirements.txt/algum Dockerfile
```

Editar código-fonte (`backend/app/**`, `frontend/src/**`) não exige rebuild nem restart — os dois serviços têm bind mount do código e hot-reload (uvicorn `--reload` e o dev server do Vite).

### Arquivos Docker

- **`backend/Dockerfile`** — single-stage `python:3.11-slim`. Só instala `requirements.txt` (nunca `requirements-dev.txt`). `CMD` lê `$PORT` (com fallback pra 8000), pensando em plataformas como o Render que injetam sua própria porta.
- **`frontend/Dockerfile`** — multi-stage com 3 alvos nomeados:
  - `dev` — `npm run dev -- --host`, usado pelo `docker-compose.yml`.
  - `build` — `ARG VITE_API_URL` (default `http://localhost:8000`) é embutido no bundle em tempo de build (o Vite embute `import.meta.env.VITE_*` na hora do `vite build`, não dá pra trocar em runtime).
  - `production` — Nginx servindo o `dist/` gerado no estágio `build`, com `frontend/nginx.conf` fazendo o fallback de SPA (`try_files ... /index.html`) para rotas como `/perfil` ou `/arvore/1` não darem 404 num refresh direto.
- **`docker-compose.yml`** (raiz) — orquestração só de desenvolvimento (usa o alvo `dev` do frontend). O volume anônimo `/app/node_modules` no serviço `frontend` é necessário: sem ele, o `node_modules` instalado no host (macOS) sobrescreveria o instalado dentro do container (Linux), e o Vite quebraria procurando os binários nativos errados do Rollup/esbuild.

### Build de produção do frontend, isolado

```bash
docker build --target production --build-arg VITE_API_URL=<url-da-api> -t florescer-frontend ./frontend
```

## Fluxo de branches

O desenvolvimento acontece na branch **`homolog`** (branch de homologação/integração) — `main` só recebe merge quando `homolog` chega numa versão testável/pronta, não a cada mudança individual. Isso vale também para deploy: enquanto não há CI/CD configurado (ver seção do Render abaixo), qualquer deploy manual deve partir de `main` já com a versão consolidada, não de `homolog` diretamente.

## Deploy no Render (pendente — não executado, sem acesso à conta)

O plano original (`extras/planos/`, não versionado) previa dois Web Services separados no Render, cada um usando seu próprio Dockerfile:

1. **API** — Runtime Docker, `Dockerfile` em `backend/Dockerfile`, variáveis de ambiente do `.env` (chaves do Supabase) configuradas no painel do Render.
2. **Frontend** — Runtime Docker, `Dockerfile` em `frontend/Dockerfile`, **precisa buildar com `--target production`** e passar `VITE_API_URL` como *build argument* (não variável de ambiente comum) apontando para a URL da API já publicada no passo 1.

Dois pontos de atenção para quando isso for feito de verdade:
- **`VITE_API_URL` é só de build**, não de runtime — se o Render permitir configurar o alvo (`--target`) e os build args por serviço, isso resolve; senão, precisa de um passo de build customizado.
- **A porta do frontend (Nginx) é estática** (`listen 80`) — diferente do backend, que já lê `$PORT` dinamicamente. Se o Render exigir que o container escute numa porta específica atribuída em runtime, o `nginx.conf` precisaria ser ajustado (ex: template com `envsubst` no entrypoint) — não implementado ainda porque não é necessário localmente.
