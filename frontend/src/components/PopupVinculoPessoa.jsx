import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "./Loading";
import NomeComCodigo from "./NomeComCodigo";
import { useFecharComEsc } from "../hooks/useFecharComEsc";

function estadoInicial(vinculoAtual) {
  if (!vinculoAtual) {
    return { caminho: "vincular_agora", codIdentificacao: "", arvoreIds: [], pessoaExistenteId: null };
  }
  if (vinculoAtual.associar_existente_id != null) {
    return {
      caminho: "associar_existente",
      codIdentificacao: "",
      arvoreIds: [],
      pessoaExistenteId: vinculoAtual.associar_existente_id,
    };
  }
  if (vinculoAtual.arvore_ids && vinculoAtual.arvore_ids.length > 0) {
    return {
      caminho: "vincular_agora",
      codIdentificacao: vinculoAtual.cod_identificacao ?? "",
      arvoreIds: vinculoAtual.arvore_ids,
      pessoaExistenteId: null,
    };
  }
  return {
    caminho: "associar_depois",
    codIdentificacao: vinculoAtual.cod_identificacao ?? "",
    arvoreIds: [],
    pessoaExistenteId: null,
  };
}

export default function PopupVinculoPessoa({
  papel,
  aberto,
  vinculoAtual = null,
  onConfirmar,
  onFechar,
}) {
  const [caminho, setCaminho] = useState("vincular_agora");
  const [codIdentificacao, setCodIdentificacao] = useState("");
  const [arvoreIds, setArvoreIds] = useState([]);
  const [pessoaExistenteId, setPessoaExistenteId] = useState(null);

  const [arvoresDisponiveis, setArvoresDisponiveis] = useState([]);
  const [pessoasDisponiveis, setPessoasDisponiveis] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  useFecharComEsc(aberto, onFechar);

  const rotuloPapel = papel === "monitor" ? "monitor" : "responsável legal";

  useEffect(() => {
    if (!aberto) return;

    const inicial = estadoInicial(vinculoAtual);
    setCaminho(inicial.caminho);
    setCodIdentificacao(inicial.codIdentificacao);
    setArvoreIds(inicial.arvoreIds);
    setPessoaExistenteId(inicial.pessoaExistenteId);

    setErro(null);
    setCarregando(true);
    const filtroArvore = papel === "monitor" ? "sem_monitor" : "sem_responsavel";
    const rotaPessoas = papel === "monitor" ? "/api/monitores" : "/api/responsaveis";

    Promise.all([
      api.get("/api/arvores", { params: { [filtroArvore]: true } }),
      api.get(rotaPessoas, { params: { disponivel: true } }),
    ])
      .then(([resArvores, resPessoas]) => {
        setArvoresDisponiveis(resArvores.data.arvores ?? []);
        setPessoasDisponiveis(resPessoas.data.dados ?? []);
      })
      .catch(() => setErro("Não foi possível carregar as opções."))
      .finally(() => setCarregando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto, papel]);

  if (!aberto) return null;

  function alternarArvore(id) {
    setArvoreIds((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  }

  function handleConfirmar() {
    if (caminho === "vincular_agora") {
      onConfirmar({ cod_identificacao: codIdentificacao || null, arvore_ids: arvoreIds });
    } else if (caminho === "associar_depois") {
      onConfirmar({ cod_identificacao: codIdentificacao || null });
    } else if (caminho === "associar_existente" && pessoaExistenteId != null) {
      onConfirmar({ associar_existente_id: pessoaExistenteId });
    }
  }

  const confirmarDesabilitado =
    caminho === "associar_existente" && pessoaExistenteId == null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onFechar}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white p-4 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-900">
            {papel === "monitor" ? "Marcar como monitor" : "Marcar como responsável legal"}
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

          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm text-forest-800">
              <input
                type="radio"
                name={`caminho-${papel}`}
                checked={caminho === "vincular_agora"}
                onChange={() => setCaminho("vincular_agora")}
              />
              Vincular árvores agora
            </label>
            <label className="flex items-center gap-2 text-sm text-forest-800">
              <input
                type="radio"
                name={`caminho-${papel}`}
                checked={caminho === "associar_depois"}
                onChange={() => setCaminho("associar_depois")}
              />
              Associar mais tarde
            </label>
            <label className="flex items-center gap-2 text-sm text-forest-800">
              <input
                type="radio"
                name={`caminho-${papel}`}
                checked={caminho === "associar_existente"}
                onChange={() => setCaminho("associar_existente")}
              />
              Associar a um já cadastrado
            </label>
          </div>

          {(caminho === "vincular_agora" || caminho === "associar_depois") && (
            <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
              Código de identificação (opcional)
              <input
                value={codIdentificacao}
                onChange={(e) => setCodIdentificacao(e.target.value)}
                className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
              />
            </label>
          )}

          {caminho === "vincular_agora" && (
            <div>
              <p className="mb-1 text-sm font-medium text-forest-800">Árvores</p>
              {carregando ? (
                <Loading />
              ) : arvoresDisponiveis.length === 0 ? (
                <p className="text-sm text-forest-600">
                  Nenhuma árvore sem {rotuloPapel} disponível.
                </p>
              ) : (
                <ul className="max-h-48 overflow-y-auto rounded-lg border border-forest-200">
                  {arvoresDisponiveis.map((arvore) => (
                    <li key={arvore.id}>
                      <label className="flex items-center gap-2 px-3 py-2 hover:bg-forest-50">
                        <input
                          type="checkbox"
                          checked={arvoreIds.includes(arvore.id)}
                          onChange={() => alternarArvore(arvore.id)}
                        />
                        {arvore.nome_crianca} - {arvore.especie}
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {caminho === "associar_existente" && (
            <div>
              {carregando ? (
                <Loading />
              ) : pessoasDisponiveis.length === 0 ? (
                <p className="text-sm text-forest-600">
                  Nenhum(a) {rotuloPapel} disponível pra associar.
                </p>
              ) : (
                <ul className="max-h-48 overflow-y-auto rounded-lg border border-forest-200">
                  {pessoasDisponiveis.map((pessoa) => (
                    <li key={pessoa.id}>
                      <label className="flex items-center gap-2 px-3 py-2 hover:bg-forest-50">
                        <input
                          type="radio"
                          name={`pessoa-existente-${papel}`}
                          checked={pessoaExistenteId === pessoa.id}
                          onChange={() => setPessoaExistenteId(pessoa.id)}
                        />
                        <NomeComCodigo
                          nome={pessoa.nome}
                          codIdentificacao={pessoa.cod_identificacao}
                        />
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="mt-3 flex justify-end gap-2">
          {vinculoAtual && (
            <button
              type="button"
              onClick={() => onConfirmar(null)}
              className="mr-auto rounded-lg px-4 py-2 font-semibold text-red-600 transition hover:bg-red-50"
            >
              Remover vínculo
            </button>
          )}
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
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
