import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "./Loading";
import PopupEditarVinculoPessoa from "./PopupEditarVinculoPessoa";

const COLUNA_ARVORE = { monitor: "id_monitor", responsavel: "id_responsavel_legal" };

export default function DetalheVinculosUsuario({ usuarioId, nomeUsuario }) {
  const [arvores, setArvores] = useState([]);
  const [monitores, setMonitores] = useState([]);
  const [responsaveis, setResponsaveis] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [popupPapel, setPopupPapel] = useState(null);
  const [mensagem, setMensagem] = useState(null);
  const [avisos, setAvisos] = useState([]);

  function carregarDados() {
    setCarregando(true);
    return Promise.all([
      api.get("/api/arvores"),
      api.get("/api/monitores"),
      api.get("/api/responsaveis"),
    ])
      .then(([resArvores, resMonitores, resResponsaveis]) => {
        setArvores(resArvores.data.arvores ?? []);
        setMonitores(resMonitores.data.dados ?? []);
        setResponsaveis(resResponsaveis.data.dados ?? []);
      })
      .finally(() => setCarregando(false));
  }

  useEffect(() => {
    carregarDados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarioId]);

  if (carregando) return <Loading />;

  const linhaMonitor = monitores.find((m) => m.user_id === usuarioId) ?? null;
  const linhaResponsavel = responsaveis.find((r) => r.user_id === usuarioId) ?? null;

  const arvoresDoMonitor = linhaMonitor
    ? arvores.filter((a) => a.id_monitor === linhaMonitor.id)
    : [];
  const arvoresDoResponsavel = linhaResponsavel
    ? arvores.filter((a) => a.id_responsavel_legal === linhaResponsavel.id)
    : [];

  const linhaAtual = popupPapel === "monitor" ? linhaMonitor : linhaResponsavel;
  const arvoresAtuais = popupPapel === "monitor" ? arvoresDoMonitor : arvoresDoResponsavel;
  const colunaArvore = popupPapel ? COLUNA_ARVORE[popupPapel] : null;
  const arvoresElegiveis = popupPapel
    ? arvores.filter(
        (a) => a[colunaArvore] == null || arvoresAtuais.some((atual) => atual.id === a.id),
      )
    : [];
  const pessoasDisponiveis = popupPapel
    ? (popupPapel === "monitor" ? monitores : responsaveis).filter(
        (pessoa) => pessoa.user_id == null,
      )
    : [];

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-medium text-forest-800">Monitor</p>
        <p className="mb-1 text-sm text-forest-600">
          {linhaMonitor
            ? `É monitor de ${arvoresDoMonitor.length} árvore(s)`
            : "Ainda não é monitor"}
        </p>
        <button
          type="button"
          onClick={() => setPopupPapel("monitor")}
          className="text-sm font-semibold text-forest-700 underline"
        >
          {linhaMonitor ? "Editar vínculo" : "Marcar como monitor"}
        </button>
      </div>

      <div>
        <p className="text-sm font-medium text-forest-800">Responsável legal</p>
        <p className="mb-1 text-sm text-forest-600">
          {linhaResponsavel
            ? `É responsável legal de ${arvoresDoResponsavel.length} árvore(s)`
            : "Ainda não é responsável legal"}
        </p>
        <button
          type="button"
          onClick={() => setPopupPapel("responsavel")}
          className="text-sm font-semibold text-forest-700 underline"
        >
          {linhaResponsavel ? "Editar vínculo" : "Marcar como responsável legal"}
        </button>
      </div>

      {mensagem && <p className="text-sm text-forest-700">{mensagem}</p>}
      {avisos.length > 0 && (
        <ul className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {avisos.map((aviso, indice) => (
            <li key={indice}>{aviso}</li>
          ))}
        </ul>
      )}

      <PopupEditarVinculoPessoa
        papel={popupPapel}
        aberto={popupPapel !== null}
        usuarioId={usuarioId}
        nomeUsuario={nomeUsuario}
        linhaAtual={linhaAtual}
        arvoresAtuais={arvoresAtuais}
        arvoresElegiveis={arvoresElegiveis}
        pessoasDisponiveis={pessoasDisponiveis}
        onSucesso={(avisosResposta) => {
          setMensagem("Vínculo atualizado com sucesso!");
          setAvisos(avisosResposta);
          setPopupPapel(null);
          carregarDados();
        }}
        onFechar={() => setPopupPapel(null)}
      />
    </div>
  );
}
