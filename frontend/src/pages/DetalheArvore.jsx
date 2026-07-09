import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import FileInput from "../components/FileInput";
import Timeline from "../components/Timeline";

export default function DetalheArvore() {
  const { id } = useParams();
  const { isAutenticado } = useAuth();

  const [arvore, setArvore] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const [mostrarForm, setMostrarForm] = useState(false);
  const [comentario, setComentario] = useState("");
  const [foto, setFoto] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroUpload, setErroUpload] = useState(null);

  async function carregarDados() {
    try {
      const [resArvore, resHistorico] = await Promise.all([
        api.get(`/api/arvore/${id}`),
        api.get(`/api/arvore/${id}/historico`),
      ]);
      setArvore(resArvore.data.arvore?.[0] ?? null);
      setHistorico(resHistorico.data.historico ?? []);
    } catch {
      setErro("Não foi possível carregar os dados desta árvore.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleUpload(event) {
    event.preventDefault();
    if (!foto) {
      setErroUpload("Selecione uma foto para enviar.");
      return;
    }

    setEnviando(true);
    setErroUpload(null);

    const formData = new FormData();
    formData.append("foto", foto);
    if (comentario) formData.append("comentario", comentario);

    try {
      await api.post(`/api/arvore/${id}/historico`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setComentario("");
      setFoto(null);
      setMostrarForm(false);
      await carregarDados();
    } catch (err) {
      setErroUpload(
        err.response?.data?.detail ?? "Não foi possível enviar a foto agora.",
      );
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Loading texto="Carregando árvore..." />;

  if (erro || !arvore) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-red-600">{erro ?? "Árvore não encontrada."}</p>
        <Link to="/" className="mt-4 inline-block text-forest-700 underline">
          Voltar para a lista
        </Link>
      </div>
    );
  }

  const marcos = [
    ...(arvore.url_foto_inicial
      ? [
          {
            id: "plantio",
            data: arvore.data_plantio,
            foto: arvore.url_foto_inicial,
            comentario: "Dia do plantio",
          },
        ]
      : []),
    ...historico.map((item) => ({
      id: item.id,
      data: item.data_atualizacao,
      foto: item.url_foto,
      comentario: item.comentario,
    })),
  ].sort((a, b) => new Date(a.data) - new Date(b.data));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/" className="text-sm text-forest-600 hover:underline">
        ← Voltar
      </Link>

      <div className="mb-8 mt-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-forest-500">
          {arvore.nome_crianca}
        </span>
        <h1 className="mt-1 text-2xl font-bold text-forest-900">
          {arvore.especie}
        </h1>
        <p className="mt-1 text-forest-700">
          {arvore.escola}
          {arvore.comunidade && ` · ${arvore.comunidade}`}
        </p>
      </div>

      <Timeline marcos={marcos} />

      {isAutenticado && (
        <div className="mt-8">
          {!mostrarForm ? (
            <button
              onClick={() => setMostrarForm(true)}
              aria-label="Adicionar foto de acompanhamento"
              className="flex items-center gap-1 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600"
            >
              <span className="text-lg leading-none">+</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
              >
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" stroke="none" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m3 16 5-5 4 4 4-4 5 5" />
              </svg>
            </button>
          ) : (
            <form
              onSubmit={handleUpload}
              className="flex flex-col gap-3 rounded-xl border border-forest-200 bg-forest-50 p-4"
            >
              <FileInput
                id="foto-historico"
                label="Foto"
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

              {erroUpload && (
                <p className="text-sm text-red-600">{erroUpload}</p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
                >
                  {enviando ? "Enviando..." : "Enviar foto"}
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarForm(false)}
                  className="rounded-lg border border-forest-300 px-4 py-2 font-semibold text-forest-700 transition hover:bg-forest-100"
                >
                  Cancelar
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
