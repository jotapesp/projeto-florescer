import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import CadastroArvore from "./CadastroArvore";

export default function EditarArvore() {
  const { id } = useParams();
  const { usuario, isAdmin } = useAuth();

  const [arvore, setArvore] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    api
      .get(`/api/arvore/${id}`)
      .then((res) => setArvore(res.data.arvore?.[0] ?? null))
      .catch(() => setErro("Não foi possível carregar os dados desta árvore."))
      .finally(() => setCarregando(false));
  }, [id]);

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

  const temPermissao = usuario?.id === arvore.cadastrado_por || isAdmin;

  if (!temPermissao) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-red-600">
          Você não tem permissão para editar esta árvore.
        </p>
        <Link
          to={`/arvore/${id}`}
          className="mt-4 inline-block text-forest-700 underline"
        >
          Voltar para a árvore
        </Link>
      </div>
    );
  }

  return <CadastroArvore modo="editar" arvoreInicial={arvore} arvoreId={id} />;
}
