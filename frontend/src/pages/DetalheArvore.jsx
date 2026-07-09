import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";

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

  const dataPlantio = arvore.data_plantio
    ? new Date(arvore.data_plantio).toLocaleDateString("pt-BR")
    : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/" className="text-sm text-forest-600 hover:underline">
        ← Voltar
      </Link>

      <div className="mt-4 overflow-hidden rounded-2xl border border-forest-200 bg-white shadow-sm">
        <div className="aspect-video w-full overflow-hidden bg-forest-100">
          {arvore.url_foto_inicial && (
            <img
              src={arvore.url_foto_inicial}
              alt={`Árvore de ${arvore.nome_crianca}`}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="p-6">
          <span className="text-xs font-semibold uppercase tracking-wide text-forest-500">
            {arvore.especie}
          </span>
          <h1 className="mt-1 text-2xl font-bold text-forest-900">
            {arvore.nome_crianca}
          </h1>
          <p className="mt-1 text-forest-700">{arvore.escola}</p>
          {arvore.comunidade && (
            <p className="text-forest-600">{arvore.comunidade}</p>
          )}
          {dataPlantio && (
            <p className="mt-2 text-sm text-forest-500">
              Plantada em {dataPlantio}
            </p>
          )}

          {isAutenticado && (
            <div className="mt-6">
              {!mostrarForm ? (
                <button
                  onClick={() => setMostrarForm(true)}
                  className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600"
                >
                  + Adicionar foto de acompanhamento
                </button>
              ) : (
                <form
                  onSubmit={handleUpload}
                  className="flex flex-col gap-3 rounded-xl border border-forest-200 bg-forest-50 p-4"
                >
                  <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
                    Foto
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
                      className="text-sm"
                    />
                  </label>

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
      </div>

      <div className="mt-10">
        <h2 className="mb-4 text-xl font-semibold text-forest-800">
          Histórico de acompanhamento
        </h2>

        {historico.length === 0 ? (
          <p className="text-forest-600">
            Ainda não há fotos de acompanhamento para esta árvore.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {historico.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 rounded-xl border border-forest-200 bg-white p-4 shadow-sm sm:flex-row"
              >
                {item.url_foto && (
                  <img
                    src={item.url_foto}
                    alt="Foto de acompanhamento"
                    className="h-40 w-full rounded-lg object-cover sm:w-40"
                  />
                )}
                <div className="flex flex-col gap-1">
                  {item.data_atualizacao && (
                    <span className="text-xs font-medium text-forest-500">
                      {new Date(item.data_atualizacao).toLocaleDateString(
                        "pt-BR",
                        { day: "2-digit", month: "long", year: "numeric" },
                      )}
                    </span>
                  )}
                  {item.comentario && (
                    <p className="text-forest-800">{item.comentario}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
