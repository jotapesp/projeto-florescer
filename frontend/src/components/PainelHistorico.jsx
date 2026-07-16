import { useEffect, useState } from "react";
import api from "../services/api";
import PainelEvento, { CampoInfo } from "./PainelEvento";
import { ETAPA_LABEL } from "../constants/etapas";
import { nomeExibicao } from "../utils/nomeExibicao";
import { parseDataSegura } from "../utils/parseDataSegura";
import { useAuth } from "../context/AuthContext";

function formatarData(data) {
  return data ? parseDataSegura(data).toLocaleDateString("pt-BR") : null;
}

export default function PainelHistorico({ evento, onClose, onEditar, onApagar }) {
  const [autorNome, setAutorNome] = useState(null);
  const { usuario, isAdmin } = useAuth();
  const podeEditar =
    isAdmin || (usuario && usuario.id === evento.registrado_por);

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
    <PainelEvento
      titulo={titulo}
      onClose={onClose}
      onEditar={podeEditar ? onEditar : undefined}
      onApagar={podeEditar ? onApagar : undefined}
    >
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
