import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "./Loading";
import { useFecharComEsc } from "../hooks/useFecharComEsc";

export default function PopupAssociarArvores({
  aberto,
  selecionados,
  onConfirmar,
  onFechar,
}) {
  const [arvores, setArvores] = useState([]);
  const [arvoreIds, setArvoreIds] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  useFecharComEsc(aberto, onFechar);

  useEffect(() => {
    if (!aberto) return;
    setArvoreIds(selecionados ?? []);
    setErro(null);
    setCarregando(true);
    api
      .get("/api/arvores")
      .then((res) => setArvores(res.data.arvores ?? []))
      .catch(() => setErro("Não foi possível carregar as árvores."))
      .finally(() => setCarregando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberto]);

  if (!aberto) return null;

  function alternarArvore(id) {
    setArvoreIds((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id],
    );
  }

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
            Associar à árvore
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
          ) : arvores.length === 0 ? (
            <p className="text-forest-600">Nenhuma árvore cadastrada.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto rounded-lg border border-forest-200">
              {arvores.map((arvore) => (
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
            onClick={() => onConfirmar(arvoreIds)}
            className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
