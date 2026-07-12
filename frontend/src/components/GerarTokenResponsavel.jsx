import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "./Loading";

export default function GerarTokenResponsavel() {
  const [responsaveis, setResponsaveis] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState(null);

  const [gerandoId, setGerandoId] = useState(null);
  const [erroToken, setErroToken] = useState(null);
  const [tokenGerado, setTokenGerado] = useState(null);

  useEffect(() => {
    setCarregando(true);
    setErroLista(null);
    api
      .get("/api/responsaveis", { params: { sem_token: true } })
      .then((res) => setResponsaveis(res.data.dados ?? []))
      .catch(() => setErroLista("Não foi possível carregar os responsáveis."))
      .finally(() => setCarregando(false));
  }, []);

  async function gerarToken(responsavel) {
    setErroToken(null);
    setTokenGerado(null);
    setGerandoId(responsavel.id);
    try {
      const formData = new FormData();
      formData.append("id_responsavel", responsavel.id);
      const res = await api.post("/api/admin/token", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setTokenGerado({
        nome: responsavel.nome,
        token: res.data.token_temporario,
        expiraEm: res.data.expira_em,
      });
      setResponsaveis((atual) => atual.filter((item) => item.id !== responsavel.id));
    } catch (err) {
      setErroToken(
        err.response?.data?.detail ?? "Não foi possível gerar o token.",
      );
    } finally {
      setGerandoId(null);
    }
  }

  if (carregando) return <Loading />;

  return (
    <div className="flex flex-col gap-4">
      {erroLista && <p className="text-sm text-red-600">{erroLista}</p>}

      {responsaveis.length === 0 ? (
        <p className="text-forest-600">
          Nenhum responsável sem token de acesso no momento.
        </p>
      ) : (
        <ul className="flex flex-col divide-y divide-forest-100 rounded-xl border border-forest-200 bg-white">
          {responsaveis.map((responsavel) => (
            <li
              key={responsavel.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <p className="font-medium text-forest-900">{responsavel.nome}</p>
                {responsavel.cod_identificacao && (
                  <p className="text-sm text-forest-600">
                    {responsavel.cod_identificacao}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => gerarToken(responsavel)}
                disabled={gerandoId === responsavel.id}
                className="rounded-lg bg-forest-700 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
              >
                {gerandoId === responsavel.id ? "Gerando..." : "Gerar token"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {erroToken && <p className="text-sm text-red-600">{erroToken}</p>}

      {tokenGerado && (
        <div className="rounded-lg bg-forest-50 p-3 text-sm">
          <p className="mb-1 font-medium text-forest-800">
            Token gerado pra {tokenGerado.nome} (expira em {tokenGerado.expiraEm}):
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded bg-white px-2 py-1 text-forest-900">
              {tokenGerado.token}
            </code>
            <button
              type="button"
              onClick={() => navigator.clipboard.writeText(tokenGerado.token)}
              className="text-xs font-semibold text-forest-700 underline"
            >
              Copiar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
