import { useEffect, useState } from "react";
import api from "../services/api";
import NomeComCodigo from "./NomeComCodigo";
import { useFecharComEsc } from "../hooks/useFecharComEsc";

export default function PopupEditarVinculoPessoa({
  papel,
  aberto,
  usuarioId,
  nomeUsuario,
  linhaAtual,
  arvoresElegiveis,
  arvoresAtuais,
  pessoasDisponiveis,
  onSucesso,
  onFechar,
}) {
  const [caminho, setCaminho] = useState("vincular_agora");
  const [nome, setNome] = useState("");
  const [codIdentificacao, setCodIdentificacao] = useState("");
  const [arvoreIds, setArvoreIds] = useState([]);
  const [pessoaExistenteId, setPessoaExistenteId] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  useFecharComEsc(aberto, onFechar);

  const rotuloPapel = papel === "monitor" ? "monitor" : "responsável legal";

  useEffect(() => {
    if (!aberto) return;
    setErro(null);
    setCaminho("vincular_agora");
    setPessoaExistenteId(null);
    if (linhaAtual) {
      setNome(linhaAtual.nome ?? "");
      setCodIdentificacao(linhaAtual.cod_identificacao ?? "");
      setArvoreIds((arvoresAtuais ?? []).map((arvore) => arvore.id));
    } else {
      setNome(nomeUsuario ?? "");
      setCodIdentificacao("");
      setArvoreIds([]);
    }
  }, [aberto, linhaAtual, arvoresAtuais, nomeUsuario]);

  if (!aberto) return null;

  function alternarArvore(id) {
    setArvoreIds((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  }

  function construirPayload() {
    if (linhaAtual || caminho === "vincular_agora") {
      return { nome, cod_identificacao: codIdentificacao || null, arvore_ids: arvoreIds };
    }
    if (caminho === "associar_depois") {
      return { nome, cod_identificacao: codIdentificacao || null };
    }
    return { associar_existente_id: pessoaExistenteId };
  }

  async function handleConfirmar() {
    setErro(null);
    setEnviando(true);
    try {
      const res = await api.post(`/api/admin/usuarios/${usuarioId}/vinculos`, {
        [papel]: construirPayload(),
      });
      onSucesso(res.data.avisos ?? []);
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível salvar o vínculo.",
      );
    } finally {
      setEnviando(false);
    }
  }

  const precisaDeNome = Boolean(linhaAtual) || caminho !== "associar_existente";
  const confirmarDesabilitado =
    enviando ||
    (precisaDeNome && !nome.trim()) ||
    (!linhaAtual && caminho === "associar_existente" && pessoaExistenteId == null);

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
            {papel === "monitor" ? "Vínculo de monitor" : "Vínculo de responsável legal"}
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

          {!linhaAtual && (
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm text-forest-800">
                <input
                  type="radio"
                  name={`caminho-editar-${papel}`}
                  checked={caminho === "vincular_agora"}
                  onChange={() => setCaminho("vincular_agora")}
                />
                Vincular árvores agora
              </label>
              <label className="flex items-center gap-2 text-sm text-forest-800">
                <input
                  type="radio"
                  name={`caminho-editar-${papel}`}
                  checked={caminho === "associar_depois"}
                  onChange={() => setCaminho("associar_depois")}
                />
                Associar mais tarde
              </label>
              <label className="flex items-center gap-2 text-sm text-forest-800">
                <input
                  type="radio"
                  name={`caminho-editar-${papel}`}
                  checked={caminho === "associar_existente"}
                  onChange={() => setCaminho("associar_existente")}
                />
                Associar a um já cadastrado
              </label>
            </div>
          )}

          {precisaDeNome && (
            <>
              <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
                Nome
                <input
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  disabled={!linhaAtual}
                  className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200 disabled:bg-forest-100 disabled:text-forest-500"
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
                Código de identificação (opcional)
                <input
                  value={codIdentificacao}
                  onChange={(e) => setCodIdentificacao(e.target.value)}
                  className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
                />
              </label>
            </>
          )}

          {(linhaAtual || caminho === "vincular_agora") && (
            <div>
              <p className="mb-1 text-sm font-medium text-forest-800">Árvores</p>
              {arvoresElegiveis.length === 0 ? (
                <p className="text-sm text-forest-600">
                  Nenhuma árvore disponível.
                </p>
              ) : (
                <ul className="max-h-48 overflow-y-auto rounded-lg border border-forest-200">
                  {arvoresElegiveis.map((arvore) => (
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

          {!linhaAtual && caminho === "associar_existente" && (
            <div>
              {pessoasDisponiveis.length === 0 ? (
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
                          name={`pessoa-existente-editar-${papel}`}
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
