import { useEffect, useState } from "react";
import api from "../services/api";
import PainelEvento, { CampoInfo } from "./PainelEvento";
import { ETAPA_LABEL } from "../constants/etapas";
import { nomeExibicao } from "../utils/nomeExibicao";
import { parseDataSegura } from "../utils/parseDataSegura";

function formatarData(data) {
  return data ? parseDataSegura(data).toLocaleDateString("pt-BR") : null;
}

export default function PainelHistorico({ evento, onClose }) {
  const [autorNome, setAutorNome] = useState(null);

  useEffect(() => {
    if (!evento.registrado_por) return undefined;
    let cancelado = false;
    api
      .get(`/api/${evento.registrado_por}/dados`)
      .then((res) => {
        if (!cancelado) setAutorNome(nomeExibicao(res.data));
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
      <CampoInfo label="Registrado por" valor={autorNome} />
    </PainelEvento>
  );
}
