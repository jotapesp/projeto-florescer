import { useEffect, useState } from "react";
import api from "../services/api";
import TreeCard from "../components/TreeCard";
import Loading from "../components/Loading";
import MapaTodasArvores from "../components/MapaTodasArvores";

export default function TodasArvores() {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    api
      .get("/api/arvores")
      .then((res) => setArvores(res.data.arvores ?? []))
      .catch(() =>
        setErro("Não foi possível carregar as árvores agora. Tente novamente mais tarde."),
      )
      .finally(() => setCarregando(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-bold text-forest-800 sm:text-3xl">
          Árvores do Projeto Florescer
        </h1>
        <p className="mt-2 text-forest-600">
          Acompanhe as árvores plantadas pelas crianças guardiãs e suas
          escolas parceiras.
        </p>
      </div>

      {carregando && <Loading texto="Carregando árvores..." />}

      {erro && !carregando && (
        <p className="text-center text-red-600">{erro}</p>
      )}

      {!carregando && !erro && (
        <div className="isolate mx-auto mb-8 h-80 w-full max-w-3xl overflow-hidden rounded-xl border border-forest-200">
          <MapaTodasArvores arvores={arvores} />
        </div>
      )}

      {!carregando && !erro && arvores.length === 0 && (
        <p className="text-center text-forest-600">
          Nenhuma árvore cadastrada ainda.
        </p>
      )}

      {!carregando && !erro && arvores.length > 0 && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {arvores.map((arvore) => (
            <TreeCard key={arvore.id} arvore={arvore} />
          ))}
        </div>
      )}
    </div>
  );
}
