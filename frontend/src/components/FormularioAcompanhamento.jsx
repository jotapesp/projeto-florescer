import { useState } from "react";
import api from "../services/api";
import FileInput from "./FileInput";
import CampoDataOpcional from "./CampoDataOpcional";
import CampoStatusViva from "./CampoStatusViva";
import { ETAPA_LABEL } from "../constants/etapas";

export default function FormularioAcompanhamento({
  arvoreId,
  statusVivaAtual,
  onSucesso,
  onCancelar,
}) {
  const [etapa, setEtapa] = useState("");
  const [comentario, setComentario] = useState("");
  const [altura, setAltura] = useState("");
  const [foto, setFoto] = useState(null);
  const [dataEvento, setDataEvento] = useState("");
  const [statusViva, setStatusViva] = useState(statusVivaAtual ?? true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setErro(null);

    if (!foto && !comentario && !altura) {
      setErro("Informe pelo menos uma foto, um comentário ou uma altura.");
      return;
    }

    setEnviando(true);

    const formData = new FormData();
    formData.append("etapa", etapa);
    if (comentario) formData.append("comentario", comentario);
    if (altura) formData.append("altura", altura);
    if (foto) formData.append("foto", foto);
    if (dataEvento) formData.append("data_evento", dataEvento);
    formData.append("status_viva", statusViva);

    try {
      await api.post(`/api/arvore/${arvoreId}/historico`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setEtapa("");
      setComentario("");
      setAltura("");
      setFoto(null);
      setDataEvento("");
      onSucesso?.();
    } catch (err) {
      setErro(
        err.response?.data?.detail ??
          "Não foi possível enviar o acompanhamento agora.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-forest-200 bg-forest-50 p-4"
    >
      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Etapa
        <select
          required
          value={etapa}
          onChange={(e) => setEtapa(e.target.value)}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
        >
          <option value="">Selecione...</option>
          {Object.entries(ETAPA_LABEL).map(([valor, rotulo]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </select>
      </label>

      <FileInput
        id="foto-historico"
        label="Foto (opcional)"
        value={foto}
        onChange={setFoto}
      />

      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Comentário (opcional)
        <textarea
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          rows={2}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          placeholder="Ex: a muda já está com 40cm e primeiras folhas"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Altura em cm (opcional)
        <input
          type="number"
          step="0.1"
          value={altura}
          onChange={(e) => setAltura(e.target.value)}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
        />
      </label>

      <CampoDataOpcional
        label="Data do ocorrido"
        labelCheckbox="Não informar a data deste ocorrido agora"
        value={dataEvento}
        onChange={setDataEvento}
      />

      <CampoStatusViva value={statusViva} onChange={setStatusViva} />

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando ? "Enviando..." : "Enviar"}
        </button>
        {onCancelar && (
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-lg border border-forest-300 px-4 py-2 font-semibold text-forest-700 transition hover:bg-forest-100"
          >
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
