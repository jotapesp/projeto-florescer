import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Loading from "../components/Loading";
import ListaArvores from "../components/ListaArvores";
import { useAcessoTemporario } from "../context/AcessoTemporarioContext";

export default function ArvoresResponsavel() {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const { responsavel, logout } = useAcessoTemporario();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/api/arvores", { params: { id_responsavel_legal: responsavel.id } })
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, [responsavel.id]);

  function handleSair() {
    logout();
    navigate("/acesso-temporario", { replace: true });
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-forest-900">Suas árvores</h1>
        <button
          type="button"
          onClick={handleSair}
          className="text-sm font-semibold text-forest-700 underline"
        >
          Sair
        </button>
      </div>

      {carregando ? <Loading /> : <ListaArvores arvores={arvores} />}
    </div>
  );
}
