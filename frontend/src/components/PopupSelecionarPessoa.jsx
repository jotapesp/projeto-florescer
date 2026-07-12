import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "./Loading";
import NomeComCodigo from "./NomeComCodigo";
import { useFecharComEsc } from "../hooks/useFecharComEsc";

export default function PopupSelecionarPessoa({ papel, aberto, onSelecionar, onFechar }) {
  const [pessoas, setPessoas] = useState([]);
  const [selecao, setSelecao] = useState(null);
  const [novoNome, setNovoNome] = useState("");
  const [novoCodigo, setNovoCodigo] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  useFecharComEsc(aberto, onFechar);

  const rotulo = papel === "monitor" ? "monitor" : "responsável legal";
  const rota = papel === "monitor" ? "/api/monitores" : "/api/responsaveis";

  useEffect(() => {
    if (!aberto) return;
    setSelecao(null);
    setNovoNome("");
    setNovoCodigo("");
    setErro(null);
    setCarregando(true);
    api
      .get(rota)
      .then((res) => setPessoas(res.data.dados ?? []))
      .catch(() => setErro("Não foi possível carregar as opções."))
      .finally(() => setCarregando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, papel]);

  if (!aberto) return null;

  async function handleConfirmar() {
    if (selecao === "novo") {
      if (!novoNome.trim()) {
        setErro("Informe o nome.");
        return;
      }
      setErro(null);
      setEnviando(true);
      try {
        const formData = new FormData();
        formData.append("nome", novoNome);
        if (novoCodigo) formData.append("cod_identificacao", novoCodigo);
        const res = await api.post(rota, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        onSelecionar({ id: res.data.dados.id, nome: novoNome });
      } catch (err) {
        setErro(
          err.response?.data?.detail ?? `Não foi possível criar o(a) ${rotulo}.`,
        );
      } finally {
        setEnviando(false);
      }
      return;
    }

    if (typeof selecao === "number") {
      const pessoa = pessoas.find((item) => item.id === selecao);
      onSelecionar({ id: selecao, nome: pessoa?.nome });
    }
  }

  const confirmarDesabilitado =
    selecao == null || enviando || (selecao === "novo" && !novoNome.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onFechar}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-md flex-col rounded-2xl bg-white p-4 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-900">
            {papel === "monitor" ? "Monitor" : "Responsável legal"}
          </h2>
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto">
          {erro && <p className="text-sm text-red-600">{erro}</p>}

          {carregando ? (
            <Loading />
          ) : (
            <ul className="flex flex-col divide-y divide-forest-100 rounded-lg border border-forest-200">
              {pessoas.map((pessoa) => (
                <li key={pessoa.id}>
                  <label className="flex items-center gap-2 px-3 py-2 hover:bg-forest-50">
                    <input
                      type="radio"
                      name={`pessoa-${papel}`}
                      checked={selecao === pessoa.id}
                      onChange={() => setSelecao(pessoa.id)}
                    />
                    <NomeComCodigo
                      nome={pessoa.nome}
                      codIdentificacao={pessoa.cod_identificacao}
                    />
                  </label>
                </li>
              ))}
              <li>
                <label className="flex items-center gap-2 px-3 py-2 hover:bg-forest-50">
                  <input
                    type="radio"
                    name={`pessoa-${papel}`}
                    checked={selecao === "novo"}
                    onChange={() => setSelecao("novo")}
                  />
                  Adicionar um novo
                </label>
              </li>
            </ul>
          )}

          {selecao === "novo" && (
            <div className="flex flex-col gap-3 rounded-lg bg-forest-50 p-3">
              <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
                Nome
                <input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
                Código de identificação (opcional)
                <input
                  value={novoCodigo}
                  onChange={(e) => setNovoCodigo(e.target.value)}
                  className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
                />
              </label>
            </div>
          )}
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={onFechar}
            className="rounded-lg border border-forest-300 px-4 py-2 font-semibold text-forest-700 transition hover:bg-forest-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirmar}
            disabled={confirmarDesabilitado}
            className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
          >
            {enviando ? "Salvando..." : "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  );
}
