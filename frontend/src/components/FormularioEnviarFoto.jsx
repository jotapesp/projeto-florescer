import { useState } from "react";
import api from "../services/api";
import FileInput from "./FileInput";

export default function FormularioEnviarFoto({ onSucesso, onCancelar }) {
  const [legenda, setLegenda] = useState("");
  const [foto, setFoto] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!foto) {
      setErro("Selecione uma foto para enviar.");
      return;
    }

    setEnviando(true);
    setErro(null);

    const formData = new FormData();
    formData.append("foto", foto);
    if (legenda) formData.append("legenda", legenda);

    try {
      const res = await api.post("/api/galeria", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setLegenda("");
      setFoto(null);
      onSucesso?.(res.data);
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível enviar a foto agora.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FileInput
        id="foto-galeria"
        label="Foto"
        value={foto}
        onChange={setFoto}
        required
      />

      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Legenda (opcional)
        <textarea
          value={legenda}
          onChange={(e) => setLegenda(e.target.value)}
          rows={2}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          placeholder="Ex: Mutirão de plantio na escola"
        />
      </label>

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando ? "Enviando..." : "Enviar foto"}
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
