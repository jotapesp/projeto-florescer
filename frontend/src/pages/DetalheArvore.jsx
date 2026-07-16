import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import Timeline from "../components/Timeline";
import Lightbox from "../components/Lightbox";
import FormularioAcompanhamento from "../components/FormularioAcompanhamento";
import PainelMapa from "../components/PainelMapa";
import PainelDireito from "../components/PainelDireito";
import arvoreVivaIcone from "../assets/tree_Alive.svg";
import arvoreMortaIcone from "../assets/dead-tree2.svg";

function IconeLocalizacao() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
    </svg>
  );
}

function IconeCalendario() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path strokeLinecap="round" d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function IconeApagar() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 7h16M9 7V4h6v3m-8 0 1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13"
      />
    </svg>
  );
}

function IconeQrcode() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 410.641 410.641"
      fill="currentColor"
      className="h-5 w-5"
    >
      <g>
        <g>
          <path d="M113.574,123.494c5.522,0,10-4.477,10-10V10c0-5.523-4.478-10-10-10H10.078c-5.522,0-10,4.477-10,10v103.494 c0,5.523,4.478,10,10,10H113.574z M20.078,20h83.496v83.494H20.078V20z" />
          <rect x="40.826" y="40.747" width="42" height="42" />
          <path d="M400.562,0H297.066c-5.522,0-10,4.477-10,10v103.494c0,5.523,4.478,10,10,10h103.496c5.521,0,10-4.477,10-10V10 C410.562,4.477,406.085,0,400.562,0z M390.562,103.494h-83.496V20h83.496V103.494z" />
          <rect x="327.814" y="40.747" width="42" height="42" />
          <path d="M400.562,287.146H297.066c-5.522,0-10,4.477-10,10v103.494c0,5.521,4.478,10,10,10h103.496c5.521,0,10-4.479,10-10 V297.146C410.562,291.623,406.085,287.146,400.562,287.146z M390.562,390.641h-83.496v-83.494h83.496V390.641z" />
          <rect x="327.814" y="327.893" width="42" height="42" />
          <path d="M62.078,294.186v-44.939h54.5c1.379,0,2.5-1.122,2.5-2.5v-47.439c0-1.378-1.121-2.5-2.5-2.5h-54.5v-44.939 c0-1.378-1.121-2.5-2.5-2.5h-57c-1.379,0-2.5,1.122-2.5,2.5v47.439c0,1.378,1.121,2.5,2.5,2.5h54.5v42.439h-54.5 c-1.379,0-2.5,1.121-2.5,2.5v47.439c0,1.377,1.121,2.5,2.5,2.5h57C60.958,296.686,62.078,295.564,62.078,294.186z" />
          <path d="M148.8,178.143c-1.379,0-2.5,1.122-2.5,2.5v55.232c0,1.378,1.121,2.5,2.5,2.5h55.232c1.379,0,2.5-1.122,2.5-2.5v-55.232 c0-1.378-1.121-2.5-2.5-2.5H148.8z" />
          <path d="M187.794,111.334h67.412c1.379,0,2.5-1.122,2.5-2.5V41.422c0-1.378-1.121-2.5-2.5-2.5h-67.412c-1.379,0-2.5,1.122-2.5,2.5 v67.412C185.294,110.212,186.416,111.334,187.794,111.334z" />
          <path d="M250.713,145.155v50.638c0,1.378,1.121,2.5,2.5,2.5h50.639c1.379,0,2.5-1.122,2.5-2.5v-50.638c0-1.378-1.121-2.5-2.5-2.5 h-50.639C251.834,142.655,250.713,143.777,250.713,145.155z" />
          <path d="M89.812,318.404H54.325c-1.379,0-2.5,1.123-2.5,2.5v32.988H2.578c-1.379,0-2.5,1.121-2.5,2.5v51.746 c0,1.379,1.121,2.5,2.5,2.5h51.747c1.379,0,2.5-1.121,2.5-2.5v-49.246h32.987c1.379,0,2.5-1.123,2.5-2.5v-35.488 C92.312,319.527,91.191,318.404,89.812,318.404z" />
          <path d="M267.083,282.918h-35.487c-1.379,0-2.5,1.122-2.5,2.5v32.986h-30.486v-32.986c0-1.378-1.121-2.5-2.5-2.5h-35.487 c-1.379,0-2.5,1.122-2.5,2.5v35.486c0,1.379,1.121,2.5,2.5,2.5h32.987v30.488h-49.247c-1.379,0-2.5,1.121-2.5,2.5v51.746 c0,1.379,1.121,2.5,2.5,2.5h51.747c1.379,0,2.5-1.121,2.5-2.5v-49.246h32.986c1.379,0,2.5-1.123,2.5-2.5v-32.988h32.987 c1.379,0,2.5-1.121,2.5-2.5v-35.486C269.583,284.04,268.462,282.918,267.083,282.918z" />
          <path d="M172.461,148.982v-35.487c0-1.378-1.121-2.5-2.5-2.5h-35.487c-1.378,0-2.5,1.122-2.5,2.5v35.487 c0,1.378,1.122,2.5,2.5,2.5h35.487C171.34,151.482,172.461,150.36,172.461,148.982z" />
          <path d="M186.787,37.987V2.5c0-1.378-1.121-2.5-2.5-2.5H148.8c-1.379,0-2.5,1.122-2.5,2.5v35.487c0,1.378,1.121,2.5,2.5,2.5 h35.486C185.667,40.487,186.787,39.366,186.787,37.987z" />
          <path d="M408.062,184.063c1.379,0,2.5-1.122,2.5-2.5v-35.487c0-1.378-1.121-2.5-2.5-2.5h-35.487c-1.379,0-2.5,1.122-2.5,2.5 v32.987h-32.987c-1.379,0-2.5,1.122-2.5,2.5v35.487c0,1.378,1.121,2.5,2.5,2.5h32.987v32.987c0,1.377,1.121,2.5,2.5,2.5h35.487 c1.379,0,2.5-1.123,2.5-2.5V217.05c0-1.378-1.121-2.5-2.5-2.5h-32.987v-30.487H408.062L408.062,184.063z" />
        </g>
      </g>
    </svg>
  );
}

export default function DetalheArvore() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario, isAutenticado, isAdmin } = useAuth();

  const [arvore, setArvore] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  const [mostrarForm, setMostrarForm] = useState(false);
  const [marcoEditando, setMarcoEditando] = useState(null);
  const [mostrarQrcode, setMostrarQrcode] = useState(false);
  const [mostrarMapa, setMostrarMapa] = useState(false);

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

  async function handleApagarArvore() {
    const confirmado = window.confirm(
      "Tem certeza que deseja apagar esta árvore? Essa ação não pode ser desfeita.",
    );
    if (!confirmado) return;

    try {
      await api.post(`/api/arvore/${id}/apagar`);
      navigate("/arvores");
    } catch (err) {
      window.alert(
        err.response?.data?.detail ?? "Não foi possível apagar a árvore.",
      );
    }
  }

  async function handleApagarMarco(marco) {
    try {
      await api.post(`/api/historico/${marco.id}/apagar`);
      await carregarDados();
    } catch (err) {
      window.alert(
        err.response?.data?.detail ?? "Não foi possível apagar o marco.",
      );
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

  const marcoInicial = {
    ...arvore,
    id: "inicial",
    tipo: "inicial",
    data: arvore.created_at,
    ordenacao: arvore.created_at,
    foto: arvore.url_foto_inicial,
    comentario: "Árvore cadastrada",
  };

  const marcos = [
    marcoInicial,
    ...historico.map((item) => ({
      id: item.id,
      tipo: "historico",
      data: item.data_evento ?? item.data_atualizacao,
      // data_evento só tem a data (sem hora) — usada sozinha, dois marcos no
      // mesmo dia empatam na ordenação. Pra desempatar, usa a data escolhida
      // no formulário + a hora real em que o registro foi criado
      // (data_atualizacao), sem afetar a data mostrada ao usuário.
      ordenacao: item.data_evento
        ? `${item.data_evento.slice(0, 10)}T${(item.data_atualizacao ?? "").slice(11) || "00:00:00"}`
        : item.data_atualizacao,
      foto: item.url_foto,
      comentario: item.comentario,
      etapa: item.etapa,
      altura: item.altura_cm,
      registrado_por: item.registrado_por,
      data_evento: item.data_evento,
      data_atualizacao: item.data_atualizacao,
    })),
  ].sort((a, b) => new Date(a.ordenacao) - new Date(b.ordenacao));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/" className="text-sm text-forest-600 hover:underline">
        ← Voltar
      </Link>

      <div className="mb-8 mt-4 flex items-start justify-between gap-3">
        <div>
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

          <span
            title={arvore.status_viva === false ? "Árvore não sobreviveu" : "Árvore viva"}
            role="img"
            aria-label={arvore.status_viva === false ? "Árvore não sobreviveu" : "Árvore viva"}
            className="mt-2 flex h-9 w-9 items-center justify-center rounded-full text-forest-600"
          >
            <img
              src={arvore.status_viva === false ? arvoreMortaIcone : arvoreVivaIcone}
              alt=""
              className="h-5 w-5"
            />
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {(usuario?.id === arvore.cadastrado_por || isAdmin) && (
            <Link
              to={`/arvore/${id}/editar`}
              title="Editar árvore"
              aria-label="Editar árvore"
              className="flex h-9 w-9 items-center justify-center rounded-full text-forest-600 transition hover:bg-forest-100 hover:text-forest-800"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-5 w-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m16.5 3.5 4 4L7 21H3v-4L16.5 3.5Z"
                />
              </svg>
            </Link>
          )}

          {isAdmin && (
            <button
              onClick={handleApagarArvore}
              title="Remover árvore"
              aria-label="Remover árvore"
              className="flex h-9 w-9 items-center justify-center rounded-full text-forest-600 transition hover:bg-red-100 hover:text-red-700"
            >
              <IconeApagar />
            </button>
          )}

          {arvore.latitude != null && arvore.longitude != null && (
            <button
              onClick={() => setMostrarMapa(true)}
              title="Ver localização da árvore"
              aria-label="Ver localização da árvore"
              className="flex h-9 w-9 items-center justify-center rounded-full text-forest-600 transition hover:bg-forest-100 hover:text-forest-800"
            >
              <IconeLocalizacao />
            </button>
          )}

          {arvore.url_qrcode && (
            <button
              onClick={() => setMostrarQrcode(true)}
              title="Ver QR Code da árvore"
              aria-label="Ver QR Code da árvore"
              className="flex h-9 w-9 items-center justify-center rounded-full text-forest-600 transition hover:bg-forest-100 hover:text-forest-800"
            >
              <IconeQrcode />
            </button>
          )}
        </div>
      </div>

      {mostrarQrcode && (
        <Lightbox
          src={arvore.url_qrcode}
          alt={`QR Code da árvore de ${arvore.nome_crianca}`}
          onClose={() => setMostrarQrcode(false)}
        />
      )}

      {mostrarMapa && (
        <PainelMapa
          latitude={arvore.latitude}
          longitude={arvore.longitude}
          statusViva={arvore.status_viva}
          onClose={() => setMostrarMapa(false)}
        />
      )}

      <Timeline
        marcos={marcos}
        onEditarMarco={setMarcoEditando}
        onApagarMarco={handleApagarMarco}
      />

      {isAutenticado && (
        <div className="mt-8">
          <button
            onClick={() => setMostrarForm(true)}
            aria-label="Adicionar foto de acompanhamento"
            className="flex items-center gap-1 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600"
          >
            <span className="text-lg leading-none">+</span>
            <IconeCalendario />
          </button>
        </div>
      )}

      <PainelDireito
        aberto={mostrarForm}
        titulo="Adicionar acompanhamento"
        onFechar={() => setMostrarForm(false)}
      >
        {mostrarForm && (
          <FormularioAcompanhamento
            arvoreId={id}
            statusVivaAtual={arvore.status_viva}
            onSucesso={async () => {
              setMostrarForm(false);
              await carregarDados();
            }}
            onCancelar={() => setMostrarForm(false)}
          />
        )}
      </PainelDireito>

      <PainelDireito
        aberto={marcoEditando !== null}
        titulo="Editar acompanhamento"
        onFechar={() => setMarcoEditando(null)}
      >
        {marcoEditando && (
          <FormularioAcompanhamento
            modo="editar"
            historicoId={marcoEditando.id}
            marcoInicial={marcoEditando}
            statusVivaAtual={arvore.status_viva}
            onSucesso={async () => {
              setMarcoEditando(null);
              await carregarDados();
            }}
            onCancelar={() => setMarcoEditando(null)}
          />
        )}
      </PainelDireito>
    </div>
  );
}
