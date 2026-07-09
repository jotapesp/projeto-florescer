import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";

function ListaArvores({ arvores }) {
  if (arvores.length === 0) {
    return (
      <p className="text-forest-600">Nenhuma árvore encontrada.</p>
    );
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
  const [painelAberto, setPainelAberto] = useState(false);

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [role, setRole] = useState("user");
  const [mensagem, setMensagem] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api
      .get("/api/arvores")
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    if (!painelAberto) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") setPainelAberto(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [painelAberto]);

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
    <div className="flex flex-col gap-10">
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-800">
            Todas as árvores cadastradas
          </h2>
          <button
            onClick={() => setPainelAberto(true)}
            className="rounded-lg bg-forest-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-forest-600"
          >
            + Cadastrar usuário
          </button>
        </div>
        {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
      </section>

      {painelAberto && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={() => setPainelAberto(false)}
        />
      )}

      <aside
        aria-hidden={!painelAberto}
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          painelAberto ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-forest-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-forest-800">
            Cadastrar novo usuário
          </h2>
          <button
            onClick={() => setPainelAberto(false)}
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

        <form
          onSubmit={handleCriarUsuario}
          className="flex flex-col gap-4 overflow-y-auto p-6"
        >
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
      </aside>
    </div>
  );
}

function PainelUsuario({ usuarioId }) {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    api
      .get("/api/arvores", { params: { cadastrado_por: usuarioId } })
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, [usuarioId]);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-forest-800">
          Árvores que você cadastrou
        </h2>
        <Link
          to="/cadastrar-arvore"
          className="text-sm font-medium text-forest-700 hover:underline"
        >
          + Cadastrar árvore
        </Link>
      </div>
      {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
    </section>
  );
}

export default function Perfil() {
  const { usuario, isAdmin, logout } = useAuth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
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

      {isAdmin ? (
        <PainelAdmin />
      ) : (
        <PainelUsuario usuarioId={usuario.id} />
      )}
    </div>
  );
}
