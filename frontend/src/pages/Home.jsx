import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Loading from "../components/Loading";
import IconButton from "../components/IconButton";
import CarrosselArvores from "../components/CarrosselArvores";
import PostCard from "../components/PostCard";
import PainelDireito from "../components/PainelDireito";
import FormularioPost from "../components/FormularioPost";

function IconePost() {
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
        d="M4 5h16M4 12h16M4 19h10"
      />
    </svg>
  );
}

export default function Home() {
  const { isAdmin } = useAuth();

  const [arvores, setArvores] = useState([]);
  const [carregandoArvores, setCarregandoArvores] = useState(true);

  const [posts, setPosts] = useState([]);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(0);
  const [carregandoPosts, setCarregandoPosts] = useState(true);

  const [painelAtivo, setPainelAtivo] = useState(null);

  useEffect(() => {
    api
      .get("/api/arvores")
      .then((res) => setArvores((res.data.arvores ?? []).slice(0, 5)))
      .finally(() => setCarregandoArvores(false));
  }, []);

  const carregarPosts = useCallback((paginaAlvo) => {
    setCarregandoPosts(true);
    api
      .get("/api/posts", { params: { pagina: paginaAlvo } })
      .then((res) => {
        setPosts(res.data.posts ?? []);
        setTotalPaginas(res.data.total_paginas ?? 0);
      })
      .finally(() => setCarregandoPosts(false));
  }, []);

  useEffect(() => {
    carregarPosts(pagina);
  }, [pagina, carregarPosts]);

  async function handleApagarPost(post) {
    const confirmado = window.confirm(
      "Tem certeza que deseja apagar este post?",
    );
    if (!confirmado) return;

    await api.post(`/api/posts/${post.id}/apagar`);
    carregarPosts(pagina);
  }

  function fecharPainel() {
    setPainelAtivo(null);
  }

  function aoSalvarPost() {
    fecharPainel();
    carregarPosts(pagina);
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 px-4 py-10">
      <section className="rounded-2xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-forest-800">
            Árvores recentes
          </h2>
          <Link
            to="/arvores"
            className="text-sm font-semibold text-forest-700 hover:text-forest-900"
          >
            Ver mais →
          </Link>
        </div>

        {carregandoArvores ? (
          <Loading texto="Carregando árvores..." />
        ) : (
          <CarrosselArvores arvores={arvores} />
        )}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-forest-800">Blog</h2>
          {isAdmin && (
            <IconButton
              icon={<IconePost />}
              label="Novo post"
              onClick={() => setPainelAtivo({ tipo: "criar" })}
            />
          )}
        </div>

        {carregandoPosts && <Loading texto="Carregando posts..." />}

        {!carregandoPosts && posts.length === 0 && (
          <p className="text-center text-forest-600">
            Nenhum post publicado ainda.
          </p>
        )}

        {!carregandoPosts && posts.length > 0 && (
          <>
            <div className="flex flex-col gap-4">
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isAdmin={isAdmin}
                  onEditar={() => setPainelAtivo({ tipo: "editar", post })}
                  onApagar={() => handleApagarPost(post)}
                />
              ))}
            </div>

            {totalPaginas > 1 && (
              <div className="mt-6 flex items-center justify-center gap-4">
                <button
                  onClick={() => setPagina((atual) => atual - 1)}
                  disabled={pagina <= 1}
                  className="rounded-lg border border-forest-300 px-4 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-100 disabled:opacity-40"
                >
                  Anterior
                </button>
                <span className="text-sm text-forest-600">
                  Página {pagina} de {totalPaginas}
                </span>
                <button
                  onClick={() => setPagina((atual) => atual + 1)}
                  disabled={pagina >= totalPaginas}
                  className="rounded-lg border border-forest-300 px-4 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-100 disabled:opacity-40"
                >
                  Próxima
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <PainelDireito
        aberto={painelAtivo !== null}
        titulo={painelAtivo?.tipo === "editar" ? "Editar post" : "Novo post"}
        onFechar={fecharPainel}
      >
        {painelAtivo && (
          <FormularioPost
            modo={painelAtivo.tipo}
            postInicial={painelAtivo.post}
            onSucesso={aoSalvarPost}
            onCancelar={fecharPainel}
          />
        )}
      </PainelDireito>
    </div>
  );
}
