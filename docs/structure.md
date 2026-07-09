# Estrutura do projeto

> Este documento reflete a estrutura **real** do repositório. Veja também [`arquitetura.md`](arquitetura.md) para o porquê de cada decisão.

```
projeto-florescer/
├── README.md
├── LICENSE
├── docker-compose.yml         # orquestração local (backend + frontend, hot-reload)
│
├── docs/                      # documentação oficial (este diretório)
│
├── backend/                   # API FastAPI
│   ├── app/
│   │   ├── main.py              # todas as rotas (sem sub-routers ainda)
│   │   ├── database.py          # clients Supabase (admin + login descartável)
│   │   ├── schemas/
│   │   │   └── users.py           # modelos Pydantic (NovoUsuarioSchema, LoginSchema)
│   │   └── utils/
│   │       └── image_helper.py    # compressão/redimensionamento de fotos (Pillow)
│   ├── tests/                   # suíte pytest (Supabase mockado)
│   ├── requirements.txt         # dependências de runtime
│   ├── requirements-dev.txt     # + pytest/pytest-mock/httpx
│   ├── pytest.ini
│   ├── Dockerfile
│   └── .dockerignore
│
├── frontend/                   # SPA React (Vite)
│   ├── src/
│   │   ├── main.jsx               # bootstrap (BrowserRouter + AuthProvider)
│   │   ├── App.jsx                # rotas
│   │   ├── index.css              # Tailwind v4 + paleta de cores + fontes
│   │   ├── assets/                 # logo.svg, logo.jpeg, imagens
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── TreeCard.jsx
│   │   │   ├── Timeline.jsx         # linha do tempo de fotos (responsiva)
│   │   │   ├── Lightbox.jsx         # overlay de imagem ampliada
│   │   │   ├── FileInput.jsx        # input de arquivo estilizado
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── Loading.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx      # sessão do usuário (localStorage)
│   │   ├── pages/
│   │   │   ├── Home.jsx             # listagem pública de árvores
│   │   │   ├── DetalheArvore.jsx    # cabeçalho compacto + linha do tempo
│   │   │   ├── CadastroArvore.jsx   # cadastro de árvore (logado)
│   │   │   ├── Login.jsx
│   │   │   ├── Perfil.jsx           # painel admin (drawer) / painel usuário
│   │   │   └── SobreProjeto.jsx     # texto institucional
│   │   └── services/
│   │       └── api.js               # instância Axios + interceptor de auth
│   ├── tests/                   # suíte Vitest + Testing Library
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── nginx.conf               # SPA fallback (build de produção)
│   ├── Dockerfile                # multi-stage: dev / build / production
│   └── .dockerignore
│
└── supabase/
    ├── config.toml
    └── migrations/               # SQL versionado, aplicado com `supabase db push`
```

## O que fica fora do controle de versão

- `.env` (raiz) e `frontend/.env` — segredos e configuração local.
- `backend/.venv` — o virtualenv do backend fica **fora do repositório**, um nível acima (`../.venv`), não dentro de `backend/`.
- `frontend/node_modules/`, `frontend/dist/`.
- `extras/` — material de apoio (guidelines de qualidade, planos de trabalho, conteúdo institucional bruto) que não é versionado; o conteúdo relevante desses arquivos foi trazido para este diretório (`docs/`) e para o `README.md` conforme necessário.
