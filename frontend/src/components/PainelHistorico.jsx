import { useEffect, useState } from "react";
import api from "../services/api";
import PainelEvento, { CampoInfo } from "./PainelEvento";

const ETAPA_LABEL = {
  semeadura: "Semeadura",
  germinacao: "Germinação",
  estufa: "Na estufa",
  plantio: "Plantio",
  pos_plantio: "Pós-plantio",
};

function formatarData(data) {
  return data ? new Date(data).toLocaleDateString("pt-BR") : null;
}

export default function PainelHistorico({ evento, onClose }) {
  const [autorEmail, setAutorEmail] = useState(null);

  useEffect(() => {
    if (!evento.registrado_por) return undefined;
    let cancelado = false;
    api
      .get(`/api/${evento.registrado_por}/email`)
      .then((res) => {
        if (!cancelado) setAutorEmail(res.data.email);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [evento.registrado_por]);

  const dataEvento = formatarData(evento.data_evento);
  const dataRegistro = formatarData(evento.data_atualizacao);
  const titulo = ETAPA_LABEL[evento.etapa] ?? "Atualização";

  return (
    <PainelEvento titulo={titulo} onClose={onClose}>
      <CampoInfo label="Comentário" valor={evento.comentario} />
      <CampoInfo
        label="Altura"
        valor={evento.altura != null ? `${evento.altura} cm` : null}
      />
      <CampoInfo label="Data do evento" valor={dataEvento} />
      {dataRegistro && dataRegistro !== dataEvento && (
        <CampoInfo label="Registrado em" valor={dataRegistro} />
      )}
      <CampoInfo label="Registrado por" valor={autorEmail} />
    </PainelEvento>
  );
}
