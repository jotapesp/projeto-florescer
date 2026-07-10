import { useState } from "react";
import api from "../services/api";
import FileInput from "./FileInput";
import GaleriaFotos from "./GaleriaFotos";
import Loading from "./Loading";

export default function FormularioPost({ modo, postInicial, onSucesso, onCancelar }) {
  const [titulo, setTitulo] = useState(postInicial?.titulo ?? "");
  const [texto, setTexto] = useState(postInicial?.texto ?? "");
  const [imagens, setImagens] = useState([]);
  const [arquivoNovo, setArquivoNovo] = useState(null);
  const [enviandoImagem, setEnviandoImagem] = useState(false);
  const [mostrandoGaleria, setMostrandoGaleria] = useState(false);
  const [fotosGaleria, setFotosGaleria] = useState([]);
  const [carregandoGaleria, setCarregandoGaleria] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const podeAdicionarImagem = modo === "criar" && imagens.length < 2;

  async function handleNovoArquivo(arquivo) {
    setArquivoNovo(arquivo);
    if (!arquivo) return;

    setEnviandoImagem(true);
    setErro(null);
    try {
      const formData = new FormData();
      formData.append("foto", arquivo);
      const res = await api.post("/api/galeria", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImagens((atual) => [...atual, res.data.dados.url_foto]);
      setArquivoNovo(null);
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível enviar a imagem agora.",
      );
    } finally {
      setEnviandoImagem(false);
    }
  }

  async function abrirGaleria() {
    setMostrandoGaleria(true);
    setCarregandoGaleria(true);
    try {
      const res = await api.get("/api/admin/galeria");
      setFotosGaleria(res.data.fotos ?? []);
    } finally {
      setCarregandoGaleria(false);
    }
  }

  function handleSelecionarDaGaleria(foto) {
    setImagens((atual) => [...atual, foto.url_foto]);
    setMostrandoGaleria(false);
  }

  function removerImagem(indice) {
    setImagens((atual) => atual.filter((_, i) => i !== indice));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setEnviando(true);
    setErro(null);

    try {
      if (modo === "editar") {
        await api.post(`/api/posts/${postInicial.id}/editar`, { titulo, texto });
      } else {
        await api.post("/api/posts", { titulo, texto, imagens });
      }
      onSucesso?.();
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível salvar o post agora.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Título
        <input
          type="text"
          value={titulo}
          onChange={(e) => setTitulo(e.target.value)}
          required
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          placeholder="Título do post"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
        Texto
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          required
          rows={5}
          className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          placeholder="Escreva a novidade..."
        />
      </label>

      {modo === "criar" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-forest-800">
            Imagens (até 2)
          </span>

          {imagens.length > 0 && (
            <div className="flex gap-3">
              {imagens.map((url, indice) => (
                <div key={url} className="relative">
                  <img
                    src={url}
                    alt="Imagem selecionada"
                    className="h-20 w-20 rounded-lg object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removerImagem(indice)}
                    aria-label="Remover imagem"
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-forest-700 text-xs text-white"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {podeAdicionarImagem && (
            <div className="flex flex-wrap items-center gap-3">
              <FileInput
                id="post-imagem-nova"
                label="Enviar nova foto"
                value={arquivoNovo}
                onChange={handleNovoArquivo}
                mostrarRotulo={false}
              />
              <button
                type="button"
                onClick={abrirGaleria}
                className="rounded-lg border border-forest-300 px-4 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-100"
              >
                Escolher da galeria
              </button>
              {enviandoImagem && (
                <span className="text-xs text-forest-600">
                  Enviando imagem...
                </span>
              )}
            </div>
          )}

          {mostrandoGaleria && (
            <div className="max-h-72 overflow-y-auto rounded-lg border border-forest-200 p-3">
              {carregandoGaleria ? (
                <Loading texto="Carregando fotos..." />
              ) : (
                <GaleriaFotos
                  fotos={fotosGaleria}
                  modoSelecao
                  onSelecionar={handleSelecionarDaGaleria}
                />
              )}
            </div>
          )}
        </div>
      )}

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando
            ? "Salvando..."
            : modo === "editar"
              ? "Salvar alterações"
              : "Publicar"}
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
