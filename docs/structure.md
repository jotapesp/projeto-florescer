meu-projeto-arvores/
├── .gitignore
├── README.md
│
├── backend/                  # Todo o ecossistema Python (API)
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py           # Ponto de entrada do FastAPI ou Flask
│   │   ├── config.py         # Variáveis de ambiente (Supabase URL, Keys)
│   │   ├── database.py       # Conexão com o Supabase Client do Python
│   │   ├── routes/           # Rotas da API separadas por contexto
│   │   │   ├── __init__.py
│   │   │   ├── arvores.py    # Rotas de listagem, detalhes e cadastro
│   │   │   └── uploads.py    # Rota específica que recebe a foto e comprime com Pillow
│   │   └── utils/
│   │       ├── __init__.py
│   │       └── image_helper.py # Lógica de compressão e redimensionamento da imagem
│   ├── requirements.txt      # Dependências (fastapi, uvicorn, supabase, pillow...)
│   └── Runtime.txt           # Especifica a versão do Python para o Render (ex: python-3.11.x)
│
└── frontend/                 # Todo o ecossistema React (Vite/CRA)
    ├── index.html
    ├── package.json
    ├── vite.config.js        # Ou config do CRA, se preferir
    ├── public/
    │   └── favicon.ico
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css         # CSS Global (resets, variáveis de cores)
        ├── components/       # Componentes reutilizáveis (Header, Spinner, Botões)
        │   ├── Header.jsx
        │   └── Loading.jsx
        ├── pages/            # Páginas principais da aplicação
        │   ├── Home.jsx      # Página institucional / Inicial
        │   ├── DetalheArvore.jsx # A página que o QR Code vai abrir
        │   └── CadastroArvore.jsx # Tela para seu amigo cadastrar novas sementes
        ├── services/
        │   └── api.js        # Configuração do Axios/Fetch apontando para o endereço da API Python
        └── styles/           # CSS específico por página ou componente
            ├── DetalheArvore.css
            └── CadastroArvore.css