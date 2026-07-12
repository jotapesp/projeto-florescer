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
│   │   ├── main.py              # todas as rotas (sem sub-routers ainda) — árvores, histórico, consentimento,
│   │   │                         # auth (login + login temporário), admin/usuários, monitores, responsáveis,
│   │   │                         # tokens de acesso temporário, galeria, blog/posts — ver docs/api.md
│   │   ├── database.py          # clients Supabase (admin singleton + login descartável)
│   │   ├── schemas/
│   │   │   ├── users.py           # NovoUsuarioSchema, LoginSchema, VinculoPessoaSchema,
│   │   │   │                       # EditarVinculosUsuarioSchema, EditarVinculoPessoaSchema
│   │   │   └── blog.py             # PostSchema, EditarPostSchema
│   │   └── utils/
│   │       ├── image_helper.py    # compressão/redimensionamento de fotos (Pillow)
│   │       ├── key.py              # random_key() — chave dos tokens de acesso temporário
│   │       └── qrcode_helper.py    # generate_qrcode() — QR code da página pública da árvore
│   ├── tests/                   # suíte pytest (Supabase mockado) — ver docs/testes.md
│   ├── requirements.txt         # dependências de runtime
│   ├── requirements-dev.txt     # + pytest/pytest-mock/httpx
│   ├── pytest.ini
│   ├── Dockerfile
│   └── .dockerignore
│
├── frontend/                   # SPA React (Vite)
│   ├── src/
│   │   ├── main.jsx               # bootstrap (BrowserRouter + AuthProvider + AcessoTemporarioProvider)
│   │   ├── App.jsx                # rotas (10 páginas, 2 guards de rota independentes)
│   │   ├── index.css              # Tailwind v4 + paleta de cores + fontes
│   │   ├── assets/                 # logo, ícones SVG inline-adaptados (tree2, access-key, all/your-pictures,
│   │   │                           # blog, calendar, qrcode, location_pin, tree_pin), foto institucional
│   │   ├── components/            # ~35 componentes — ver tabela abaixo
│   │   ├── context/
│   │   │   ├── AuthContext.jsx             # sessão de usuário logado (localStorage: florescer_usuario)
│   │   │   └── AcessoTemporarioContext.jsx # sessão de responsável via token (localStorage: florescer_acesso_temporario)
│   │   ├── pages/                 # 10 páginas — ver tabela abaixo
│   │   ├── services/
│   │   │   └── api.js               # instância Axios + interceptor de x-usuario-id
│   │   ├── utils/
│   │   │   ├── geolocalizacao.js     # obterLocalizacaoAtual() — wrapper de navigator.geolocation
│   │   │   ├── iconeLocalizacao.js   # ícone Leaflet compartilhado pelos mapas
│   │   │   ├── nomeExibicao.js       # nome de exibição a partir de {nome, sobrenome, email}
│   │   │   └── parseDataSegura.js    # parse de datas YYYY-MM-DD sem shift de fuso horário
│   │   ├── constants/
│   │   │   ├── etapas.js             # ETAPA_LABEL — rótulos da enum `stage` do histórico
│   │   │   └── localizacaoPadrao.js  # FIGUEIRAO — centro padrão dos mapas
│   │   └── hooks/
│   │       └── useFecharComEsc.js    # fecha modal/painel com Esc, reusado por quase todo popup
│   ├── tests/                   # suíte Vitest + Testing Library — ver docs/testes.md
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── nginx.conf               # SPA fallback (build de produção)
│   ├── Dockerfile                # multi-stage: dev / build / production
│   └── .dockerignore
│
└── supabase/
    ├── config.toml
    └── migrations/               # SQL versionado, aplicado com `supabase db push` — ver docs/banco-de-dados.md
```

## Páginas (`frontend/src/pages/`)

| Página | Rota | Guard |
|---|---|---|
| `Home.jsx` | `/` | — |
| `TodasArvores.jsx` | `/arvores` | — |
| `DetalheArvore.jsx` | `/arvore/:id` | — |
| `SobreProjeto.jsx` | `/sobre-projeto` | — |
| `Login.jsx` | `/login` | — |
| `Perfil.jsx` | `/perfil` | `ProtectedRoute` |
| `CadastroArvore.jsx` | `/cadastrar-arvore` | `ProtectedRoute` |
| `EditarArvore.jsx` | `/arvore/:id/editar` | `ProtectedRoute` |
| `AcessoTemporario.jsx` | `/acesso-temporario` | — |
| `ArvoresResponsavel.jsx` | `/acesso-temporario/arvores` | `ProtectedRouteTemporario` |
| (catch-all) | `*` | renderiza `Home` |

`CadastroArvore.jsx` também é usado como componente embutido (não via rota) dentro de `Perfil.jsx` e de `EditarArvore.jsx`, controlado por uma prop `modo` (`"criar"`/`"editar"`).

## Componentes (`frontend/src/components/`)

| Componente | Papel |
|---|---|
| `CampoDataOpcional.jsx` | checkbox + input de data para um campo de data opcional |
| `CamposArvoreExtras.jsx` | campos extras do cadastro de árvore (nome científico, turma, local, datas) |
| `CarrosselArvores.jsx` | carrossel horizontal de árvores recentes (`Home`) |
| `DetalheVinculosUsuario.jsx` | painel admin: vínculos de monitor/responsável de um usuário |
| `FileInput.jsx` | input de arquivo estilizado |
| `FormularioAcompanhamento.jsx` | formulário de novo evento de histórico (etapa/foto/altura/data) |
| `FormularioEnviarFoto.jsx` | upload de foto para a galeria geral, com associação a árvores |
| `FormularioPost.jsx` | criar/editar post do blog, com até 2 imagens |
| `GaleriaFotos.jsx` | grade de fotos (modo normal = Lightbox, modo seleção = callback) |
| `GerarTokenResponsavel.jsx` | painel admin: gerar token de acesso temporário por responsável |
| `IconButton.jsx` | botão pílula ícone+label (navegação lateral admin/usuário) |
| `Lightbox.jsx` | overlay de imagem ampliada, com nome do autor |
| `ListaArvores.jsx` | lista simples (não grade) de árvores |
| `Loading.jsx` | spinner + texto de carregamento |
| `MapaArvore.jsx` | mapa Leaflet de uma árvore (marcador único) |
| `MapaLocalizacaoManual.jsx` | mapa Leaflet com marcador arrastável (correção manual de localização) |
| `MapaTodasArvores.jsx` | mapa Leaflet com todas as árvores |
| `Navbar.jsx` | barra de navegação fixa, com estado dependente dos dois contextos de auth |
| `NomeComCodigo.jsx` | nome + código de identificação (monitor/responsável) |
| `PainelDireito.jsx` | painel lateral deslizante genérico (contêiner de formulários) |
| `PainelEvento.jsx` | casca de modal genérico (+ `CampoInfo`) |
| `PainelEventoInicial.jsx` | modal de detalhe do evento inicial (semeadura/plantio) |
| `PainelHistorico.jsx` | modal de detalhe de um evento de histórico |
| `PainelLocalizacaoManual.jsx` | modal com `MapaLocalizacaoManual` + confirmar/cancelar |
| `PainelMapa.jsx` | modal com `MapaArvore` |
| `PopupAssociarArvores.jsx` | modal de seleção múltipla de árvores (associar foto da galeria) |
| `PopupEditarVinculoPessoa.jsx` | modal admin: editar vínculo de monitor/responsável de um usuário |
| `PopupSelecionarPessoa.jsx` | modal: selecionar/criar monitor ou responsável no cadastro de árvore |
| `PopupVinculoPessoa.jsx` | modal: definir vínculo de monitor/responsável ao criar um novo usuário |
| `PostCard.jsx` | card de post do blog (imagens, autor, editar/apagar se admin) |
| `ProtectedRoute.jsx` | guarda de rota — exige `AuthContext` |
| `ProtectedRouteTemporario.jsx` | guarda de rota — exige `AcessoTemporarioContext` |
| `Timeline.jsx` | linha do tempo de marcos (evento inicial + histórico) |
| `TreeCard.jsx` | card completo de árvore (grade de `TodasArvores`) |

## O que fica fora do controle de versão

- `.env` (raiz) e `frontend/.env` — segredos e configuração local.
- `backend/.venv` — o virtualenv do backend fica **fora do repositório**, um nível acima (`../.venv`), não dentro de `backend/`.
- `frontend/node_modules/`, `frontend/dist/`.
- `extras/` — material de apoio (guidelines de qualidade, planos de trabalho, conteúdo institucional bruto) que não é versionado; o conteúdo relevante desses arquivos foi trazido para este diretório (`docs/`) e para o `README.md` conforme necessário.
