import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from?.pathname ?? "/perfil";

  async function handleSubmit(event) {
    event.preventDefault();
    setErro(null);
    setEnviando(true);

    try {
      const res = await api.post("/api/auth/login", { email, password: senha });
      login(res.data.dados_usuario);
      navigate(destino, { replace: true });
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível entrar. Verifique suas credenciais.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="mb-1 text-2xl font-bold text-forest-800">Entrar</h1>
      <p className="mb-8 text-forest-600">
        Acesse sua conta para cadastrar árvores e acompanhar seu crescimento.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          E-mail
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 text-forest-900 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Senha
          <input
            type="password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 text-forest-900 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="mt-2 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>

      <Link
        to="/acesso-temporario"
        className="mt-6 text-center text-sm font-semibold text-forest-700 underline"
      >
        Tem um código de acesso temporário? Acesse aqui
      </Link>
    </div>
  );
}
