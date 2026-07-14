import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import FileInput from "../components/FileInput";
import CampoStatusViva from "../components/CampoStatusViva";
import CamposArvoreExtras from "../components/CamposArvoreExtras";
import PainelLocalizacaoManual from "../components/PainelLocalizacaoManual";
import PopupSelecionarPessoa from "../components/PopupSelecionarPessoa";
import { obterLocalizacaoAtual } from "../utils/geolocalizacao";
import { FIGUEIRAO } from "../constants/localizacaoPadrao";

export default function CadastroArvore({
  modo = "criar",
  arvoreInicial = null,
  arvoreId = null,
}) {
  const [especie, setEspecie] = useState(arvoreInicial?.especie ?? "");
  const [nomeCrianca, setNomeCrianca] = useState(
    arvoreInicial?.nome_crianca ?? "",
  );
  const [escola, setEscola] = useState(arvoreInicial?.escola ?? "");
  const [comunidade, setComunidade] = useState(arvoreInicial?.comunidade ?? "");
  const [foto, setFoto] = useState(null);
  const [statusViva, setStatusViva] = useState(arvoreInicial?.status_viva ?? true);

  const [latitude, setLatitude] = useState(arvoreInicial?.latitude ?? null);
  const [longitude, setLongitude] = useState(arvoreInicial?.longitude ?? null);
  const [mostrarModalLocalizacao, setMostrarModalLocalizacao] = useState(false);
  const [buscandoLocalizacao, setBuscandoLocalizacao] = useState(false);
  const [mostrarMapaManual, setMostrarMapaManual] = useState(false);

  const [monitorSelecionado, setMonitorSelecionado] = useState(null);
  const [responsavelSelecionado, setResponsavelSelecionado] = useState(null);
  const [popupPessoa, setPopupPessoa] = useState(null);

  useEffect(() => {
    if (modo !== "criar") return;
    obterLocalizacaoAtual().then((localizacao) => {
      if (localizacao) {
        setLatitude(localizacao.latitude);
        setLongitude(localizacao.longitude);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (arvoreInicial?.id_monitor != null) {
      api.get("/api/monitores").then((res) => {
        const pessoa = (res.data.dados ?? []).find(
          (item) => item.id === arvoreInicial.id_monitor,
        );
        if (pessoa) setMonitorSelecionado({ id: pessoa.id, nome: pessoa.nome });
      });
    }
    if (arvoreInicial?.id_responsavel_legal != null) {
      api.get("/api/responsaveis").then((res) => {
        const pessoa = (res.data.dados ?? []).find(
          (item) => item.id === arvoreInicial.id_responsavel_legal,
        );
        if (pessoa) setResponsavelSelecionado({ id: pessoa.id, nome: pessoa.nome });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [extras, setExtras] = useState({
    nome_cientifico: arvoreInicial?.nome_cientifico ?? "",
    turma: arvoreInicial?.turma ?? "",
    local_destino: arvoreInicial?.local_destino ?? "",
    data_semeadura: arvoreInicial?.data_semeadura?.slice(0, 10) ?? "",
    data_plantio: arvoreInicial?.data_plantio?.slice(0, 10) ?? "",
  });

  function handleExtraChange(campo, valor) {
    setExtras((atual) => ({ ...atual, [campo]: valor }));
  }

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const navigate = useNavigate();

  const fotoAtualExiste = modo === "editar" && Boolean(arvoreInicial?.url_foto_inicial);

  async function enviarFormulario() {
    setEnviando(true);

    const formData = new FormData();
    formData.append("especie", especie);
    formData.append("nome_crianca", nomeCrianca);
    formData.append("escola", escola);
    if (comunidade) formData.append("comunidade", comunidade);
    if (foto) formData.append("foto", foto);
    if (extras.nome_cientifico) formData.append("nome_cientifico", extras.nome_cientifico);
    if (extras.turma) formData.append("turma", extras.turma);
    if (extras.local_destino) formData.append("local_destino", extras.local_destino);
    if (extras.data_semeadura) formData.append("data_semeadura", extras.data_semeadura);
    if (extras.data_plantio) formData.append("data_plantio", extras.data_plantio);
    if (latitude != null) formData.append("latitude", latitude);
    if (longitude != null) formData.append("longitude", longitude);
    if (monitorSelecionado) formData.append("id_monitor", monitorSelecionado.id);
    if (responsavelSelecionado)
      formData.append("id_responsavel_legal", responsavelSelecionado.id);
    if (modo === "editar") formData.append("status_viva", statusViva);

    try {
      if (modo === "editar") {
        await api.post(`/api/arvore/${arvoreId}/editar`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        navigate(`/arvore/${arvoreId}`);
      } else {
        const res = await api.post("/api/arvores", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        const novaArvoreId = res.data.dados?.id;
        navigate(novaArvoreId ? `/arvore/${novaArvoreId}` : "/perfil");
      }
    } catch (err) {
      setErro(
        err.response?.data?.detail ??
          (modo === "editar"
            ? "Não foi possível salvar as alterações."
            : "Não foi possível cadastrar a árvore."),
      );
    } finally {
      setEnviando(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErro(null);

    const temFotoFinal = Boolean(foto) || fotoAtualExiste;
    if (!temFotoFinal && !extras.data_semeadura && !extras.data_plantio) {
      setErro(
        "Informe pelo menos uma foto, uma data de semeadura ou uma data de plantio.",
      );
      return;
    }

    if (modo === "criar" && (latitude == null || longitude == null)) {
      setMostrarModalLocalizacao(true);
      return;
    }

    await enviarFormulario();
  }

  async function confirmarSemLocalizacao() {
    setMostrarModalLocalizacao(false);
    await enviarFormulario();
  }

  async function tentarObterLocalizacaoNovamente() {
    setMostrarModalLocalizacao(false);
    setBuscandoLocalizacao(true);
    const localizacao = await obterLocalizacaoAtual();
    if (localizacao) {
      setLatitude(localizacao.latitude);
      setLongitude(localizacao.longitude);
    }
    setBuscandoLocalizacao(false);
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="mb-1 text-2xl font-bold text-forest-900">
        {modo === "editar" ? "Editar árvore" : "Cadastrar árvore"}
      </h1>
      <p className="mb-8 text-forest-600">
        {modo === "editar"
          ? "Atualize os dados desta árvore."
          : "Registre uma nova árvore plantada e sua criança guardiã."}
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Espécie
          <input
            required
            value={especie}
            onChange={(e) => setEspecie(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Nome da criança guardiã
          <input
            required
            value={nomeCrianca}
            onChange={(e) => setNomeCrianca(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Escola
          <input
            required
            value={escola}
            onChange={(e) => setEscola(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Comunidade (opcional)
          <input
            value={comunidade}
            onChange={(e) => setComunidade(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        {fotoAtualExiste && (
          <div className="flex flex-col gap-1 text-sm font-medium text-forest-800">
            Foto atual
            <img
              src={arvoreInicial.url_foto_inicial}
              alt="Foto atual da árvore"
              className="h-32 w-32 rounded-lg object-cover"
            />
          </div>
        )}

        <FileInput
          id="foto-plantio"
          label={modo === "editar" ? "Trocar foto (opcional)" : "Foto (opcional)"}
          value={foto}
          onChange={setFoto}
        />

        {modo === "editar" && (
          <CampoStatusViva value={statusViva} onChange={setStatusViva} />
        )}

        <div className="mt-2 flex flex-col gap-4 border-t border-forest-200 pt-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-forest-500">
            Informações adicionais
          </h2>
          <CamposArvoreExtras valores={extras} onChange={handleExtraChange} />
        </div>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        {buscandoLocalizacao && (
          <p className="text-xs text-forest-500">Buscando localização...</p>
        )}

        <button
          type="button"
          onClick={() => setMostrarMapaManual(true)}
          className="self-start text-sm font-semibold text-forest-700 underline"
        >
          Informar localização manualmente
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPopupPessoa("monitor")}
            className="self-start text-sm font-semibold text-forest-700 underline"
          >
            {monitorSelecionado ? `Monitor: ${monitorSelecionado.nome}` : "Definir monitor"}
          </button>
          {monitorSelecionado && (
            <button
              type="button"
              onClick={() => setMonitorSelecionado(null)}
              className="text-xs text-red-600 underline"
            >
              Remover
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPopupPessoa("responsavel")}
            className="self-start text-sm font-semibold text-forest-700 underline"
          >
            {responsavelSelecionado
              ? `Responsável legal: ${responsavelSelecionado.nome}`
              : "Definir responsável legal"}
          </button>
          {responsavelSelecionado && (
            <button
              type="button"
              onClick={() => setResponsavelSelecionado(null)}
              className="text-xs text-red-600 underline"
            >
              Remover
            </button>
          )}
        </div>

        <button
          type="submit"
          disabled={enviando}
          className="mt-2 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando
            ? "Salvando..."
            : modo === "editar"
              ? "Salvar alterações"
              : "Cadastrar árvore"}
        </button>
      </form>

      {mostrarModalLocalizacao && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setMostrarModalLocalizacao(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="mb-2 text-lg font-semibold text-forest-900">
              Localização não encontrada
            </h2>
            <p className="mb-6 text-sm text-forest-700">
              Não conseguimos obter a localização desta árvore. Você pode
              cadastrá-la sem localização ou tentar novamente.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={confirmarSemLocalizacao}
                className="rounded-lg border border-forest-300 px-4 py-2 font-semibold text-forest-700 transition hover:bg-forest-100"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={tentarObterLocalizacaoNovamente}
                className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600"
              >
                Inserir localização
              </button>
            </div>
          </div>
        </div>
      )}

      {mostrarMapaManual && (
        <PainelLocalizacaoManual
          latitudeInicial={latitude ?? FIGUEIRAO[0]}
          longitudeInicial={longitude ?? FIGUEIRAO[1]}
          zoomInicial={latitude != null ? 15 : 12}
          onConfirmar={(lat, lng) => {
            setLatitude(lat);
            setLongitude(lng);
            setMostrarMapaManual(false);
          }}
          onCancelar={() => setMostrarMapaManual(false)}
        />
      )}

      <PopupSelecionarPessoa
        papel={popupPessoa}
        aberto={popupPessoa !== null}
        onSelecionar={(pessoa) => {
          if (popupPessoa === "monitor") setMonitorSelecionado(pessoa);
          else setResponsavelSelecionado(pessoa);
          setPopupPessoa(null);
        }}
        onFechar={() => setPopupPessoa(null)}
      />
    </div>
  );
}
