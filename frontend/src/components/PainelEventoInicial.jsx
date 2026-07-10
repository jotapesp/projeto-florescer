import { useEffect, useState } from "react";
import api from "../services/api";
import PainelEvento, { CampoInfo } from "./PainelEvento";

function formatarData(data) {
  return data ? new Date(data).toLocaleDateString("pt-BR") : null;
}

export default function PainelEventoInicial({ arvore, onClose }) {
  const [autorEmail, setAutorEmail] = useState(null);

  useEffect(() => {
    if (!arvore.cadastrado_por) return undefined;
    let cancelado = false;
    api
      .get(`/api/${arvore.cadastrado_por}/email`)
      .then((res) => {
        if (!cancelado) setAutorEmail(res.data.email);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [arvore.cadastrado_por]);

  const coordenadas =
    arvore.latitude != null && arvore.longitude != null
      ? `${arvore.latitude}, ${arvore.longitude}`
      : null;

  return (
    <PainelEvento titulo="Árvore cadastrada" onClose={onClose}>
      <CampoInfo label="Espécie" valor={arvore.especie} />
      <CampoInfo label="Nome científico" valor={arvore.nome_cientifico} />
      <CampoInfo label="Criança guardiã" valor={arvore.nome_crianca} />
      <CampoInfo label="Escola" valor={arvore.escola} />
      <CampoInfo label="Comunidade" valor={arvore.comunidade} />
      <CampoInfo label="Turma" valor={arvore.turma} />
      <CampoInfo label="Semeadura" valor={formatarData(arvore.data_semeadura)} />
      <CampoInfo label="Plantio" valor={formatarData(arvore.data_plantio)} />
      <CampoInfo label="Local de destino" valor={arvore.local_destino} />
      <CampoInfo label="Coordenadas" valor={coordenadas} />
      <CampoInfo label="Cadastrada por" valor={autorEmail} />
      <CampoInfo label="Cadastrada em" valor={formatarData(arvore.created_at)} />
    </PainelEvento>
  );
}
