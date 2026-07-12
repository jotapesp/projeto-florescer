import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAcessoTemporario } from "../context/AcessoTemporarioContext";

export default function AcessoTemporario() {
  const [token, setToken] = useState("");
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const { login } = useAcessoTemporario();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.from?.pathname ?? "/acesso-temporario/arvores";

  async function handleSubmit(event) {
    event.preventDefault();
    setErro(null);
    setEnviando(true);

    try {
      const res = await api.post("/api/auth/login/temporario", null, {
        params: { token },
      });
      login({ id: res.data.id_responsavel });
      navigate(destino, { replace: true });
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível acessar com esse token.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="mb-1 text-2xl font-bold text-forest-800">Acesso temporário</h1>
      <p className="mb-8 text-forest-600">
        Cole aqui o código de acesso que a escola/comunidade entregou pra você
        acompanhar a árvore.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Código de acesso
          <input
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="ex.: 8f14e...#a1b2c3d4"
            className="rounded-lg border border-forest-200 px-3 py-2 text-forest-900 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="mt-2 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando ? "Entrando..." : "Acessar"}
        </button>
      </form>
    </div>
  );
}
