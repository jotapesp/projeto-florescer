import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import IconButton from "../components/IconButton";
import GaleriaFotos from "../components/GaleriaFotos";
import FormularioEnviarFoto from "../components/FormularioEnviarFoto";
import CadastroArvore from "./CadastroArvore";

function IconePessoa() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.2-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.8-3.6-5-8-5Z" />
    </svg>
  );
}

function IconeImagem() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
      <path strokeLinecap="round" strokeLinejoin="round" d="m3 16 5-5 4 4 4-4 5 5" />
    </svg>
  );
}

function IconeGaleria() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function IconeMinhasFotos() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="7" y="7" width="14" height="14" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function IconeArvore() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <circle cx="12" cy="9" r="6" />
      <path strokeLinecap="round" d="M12 15v6" />
    </svg>
  );
}

function IconeCasa() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 11.5 12 4l9 7.5" />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 10v9a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1v-9"
      />
    </svg>
  );
}

function useFecharComEsc(ativo, aoFechar) {
  useEffect(() => {
    if (!ativo) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") aoFechar();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [ativo, aoFechar]);
}

function PainelDireito({ aberto, titulo, onFechar, children }) {
  return (
    <>
      {aberto && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={onFechar} />
      )}

      <aside
        aria-hidden={!aberto}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          aberto ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-forest-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-forest-800">{titulo}</h2>
          <button
            onClick={onFechar}
            aria-label="Fechar"
            className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-forest-100 hover:text-forest-900"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="p-6">{children}</div>
      </aside>
    </>
  );
}

function ListaArvores({ arvores }) {
  if (arvores.length === 0) {
    return <p className="text-forest-600">Nenhuma árvore encontrada.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-forest-100 rounded-xl border border-forest-200 bg-white">
      {arvores.map((arvore) => (
        <li key={arvore.id}>
          <Link
            to={`/arvore/${arvore.id}`}
            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-forest-50"
          >
            <div>
              <p className="font-medium text-forest-900">
                {arvore.nome_crianca}
              </p>
              <p className="text-sm text-forest-600">
                {arvore.especie} · {arvore.escola}
              </p>
            </div>
            <span className="text-sm text-forest-500">Ver →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PainelAdmin() {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [fotos, setFotos] = useState([]);
  const [carregandoFotos, setCarregandoFotos] = useState(false);

  const [visaoCentral, setVisaoCentral] = useState("inicio");
  const [painelAtivo, setPainelAtivo] = useState(null);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState("user");
  const [mensagem, setMensagem] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useFecharComEsc(painelAtivo !== null, () => setPainelAtivo(null));

  useEffect(() => {
    api
      .get("/api/arvores")
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, []);

  async function abrirTodasAsFotos() {
    setVisaoCentral("todas-fotos");
    setCarregandoFotos(true);
    try {
      const res = await api.get("/api/admin/galeria");
      setFotos(res.data.fotos ?? []);
    } finally {
      setCarregandoFotos(false);
    }
  }

  async function abrirMinhasFotos() {
    setVisaoCentral("minhas-fotos");
    setCarregandoFotos(true);
    try {
      const res = await api.get("/api/galeria");
      setFotos(res.data.fotos ?? []);
    } finally {
      setCarregandoFotos(false);
    }
  }

  async function handleCriarUsuario(event) {
    event.preventDefault();
    setMensagem(null);
    setErro(null);
    setEnviando(true);

    try {
      const res = await api.post("/api/admin/usuarios", {
        email,
        password: senha,
        role,
      });
      setMensagem(res.data.mensagem);
      setEmail("");
      setSenha("");
      setRole("user");
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível cadastrar o usuário.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      <nav className="grid grid-cols-2 gap-3 md:w-48">
        <IconButton
          icon={<IconePessoa />}
          label="Cadastrar usuário"
          onClick={() => setPainelAtivo("cadastrar-usuario")}
          active={painelAtivo === "cadastrar-usuario"}
        />
        <IconButton
          icon={<IconeImagem />}
          label="Enviar foto"
          onClick={() => setPainelAtivo("enviar-foto")}
          active={painelAtivo === "enviar-foto"}
        />
        <IconButton
          icon={<IconeGaleria />}
          label="Buscar todas as fotos"
          onClick={abrirTodasAsFotos}
          active={visaoCentral === "todas-fotos"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeMinhasFotos />}
          label="Buscar suas fotos"
          onClick={abrirMinhasFotos}
          active={visaoCentral === "minhas-fotos"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeArvore />}
          label="Cadastrar árvore"
          onClick={() => setVisaoCentral("cadastrar-arvore")}
          active={visaoCentral === "cadastrar-arvore"}
        />
        <IconButton
          icon={<IconeCasa />}
          label="Voltar à página inicial"
          onClick={() => setVisaoCentral("inicio")}
          active={visaoCentral === "inicio"}
          showPlus={false}
        />
      </nav>

      <div className="flex-1">
        {visaoCentral === "inicio" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Todas as árvores cadastradas
            </h2>
            {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
          </section>
        )}

        {visaoCentral === "cadastrar-arvore" && <CadastroArvore />}

        {visaoCentral === "todas-fotos" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Todas as fotos da galeria
            </h2>
            {carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />}
          </section>
        )}

        {visaoCentral === "minhas-fotos" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Suas fotos
            </h2>
            {carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />}
          </section>
        )}
      </div>

      <PainelDireito
        aberto={painelAtivo !== null}
        titulo={
          painelAtivo === "cadastrar-usuario"
            ? "Cadastrar novo usuário"
            : "Enviar foto"
        }
        onFechar={() => setPainelAtivo(null)}
      >
        {painelAtivo === "cadastrar-usuario" && (
          <form onSubmit={handleCriarUsuario} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              E-mail
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Senha
              <input
                type="password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Papel
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              >
                <option value="user">Usuário</option>
                <option value="admin">Administrador</option>
              </select>
            </label>

            {mensagem && <p className="text-sm text-forest-700">{mensagem}</p>}
            {erro && <p className="text-sm text-red-600">{erro}</p>}

            <button
              type="submit"
              disabled={enviando}
              className="mt-2 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
            >
              {enviando ? "Cadastrando..." : "Cadastrar"}
            </button>
          </form>
        )}

        {painelAtivo === "enviar-foto" && (
          <FormularioEnviarFoto
            onSucesso={() => {
              setPainelAtivo(null);
              if (visaoCentral === "minhas-fotos") abrirMinhasFotos();
            }}
            onCancelar={() => setPainelAtivo(null)}
          />
        )}
      </PainelDireito>
    </div>
  );
}

function PainelUsuario({ usuarioId }) {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [fotos, setFotos] = useState([]);
  const [carregandoFotos, setCarregandoFotos] = useState(false);

  const [visaoCentral, setVisaoCentral] = useState("inicio");
  const [painelAtivo, setPainelAtivo] = useState(null);

  useFecharComEsc(painelAtivo !== null, () => setPainelAtivo(null));

  useEffect(() => {
    api
      .get("/api/arvores", { params: { cadastrado_por: usuarioId } })
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, [usuarioId]);

  async function abrirMinhasFotos() {
    setVisaoCentral("minhas-fotos");
    setCarregandoFotos(true);
    try {
      const res = await api.get("/api/galeria");
      setFotos(res.data.fotos ?? []);
    } finally {
      setCarregandoFotos(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      <nav className="grid grid-cols-2 gap-3 md:w-48">
        <IconButton
          icon={<IconeImagem />}
          label="Enviar foto"
          onClick={() => setPainelAtivo("enviar-foto")}
          active={painelAtivo === "enviar-foto"}
        />
        <IconButton
          icon={<IconeMinhasFotos />}
          label="Buscar suas fotos"
          onClick={abrirMinhasFotos}
          active={visaoCentral === "minhas-fotos"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeArvore />}
          label="Cadastrar árvore"
          onClick={() => setVisaoCentral("cadastrar-arvore")}
          active={visaoCentral === "cadastrar-arvore"}
        />
        <IconButton
          icon={<IconeCasa />}
          label="Voltar à página inicial"
          onClick={() => setVisaoCentral("inicio")}
          active={visaoCentral === "inicio"}
          showPlus={false}
        />
      </nav>

      <div className="flex-1">
        {visaoCentral === "inicio" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Árvores que você cadastrou
            </h2>
            {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
          </section>
        )}

        {visaoCentral === "cadastrar-arvore" && <CadastroArvore />}

        {visaoCentral === "minhas-fotos" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-forest-800">
              Suas fotos
            </h2>
            {carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />}
          </section>
        )}
      </div>

      <PainelDireito
        aberto={painelAtivo !== null}
        titulo="Enviar foto"
        onFechar={() => setPainelAtivo(null)}
      >
        <FormularioEnviarFoto
          onSucesso={() => {
            setPainelAtivo(null);
            if (visaoCentral === "minhas-fotos") abrirMinhasFotos();
          }}
          onCancelar={() => setPainelAtivo(null)}
        />
      </PainelDireito>
    </div>
  );
}

export default function Perfil() {
  const { usuario, isAdmin, logout } = useAuth();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-forest-900">Meu perfil</h1>
          <p className="text-forest-600">{usuario?.email}</p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-forest-300 px-3 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-100"
        >
          Sair
        </button>
      </div>

      {isAdmin ? <PainelAdmin /> : <PainelUsuario usuarioId={usuario.id} />}
    </div>
  );
}
