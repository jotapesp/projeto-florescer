import { useEffect, useState } from "react";
import api from "../services/api";
import Lightbox from "./Lightbox";
import { nomeExibicao } from "../utils/nomeExibicao";

function IconeEditar() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m16.5 3.5 4 4L7 21H3v-4L16.5 3.5Z"
      />
    </svg>
  );
}

function IconeApagar() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-4 w-4"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 7h16M9 7V4h6v3m-8 0 1 13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1l1-13"
      />
    </svg>
  );
}

export default function PostCard({ post, isAdmin, onEditar, onApagar }) {
  const [imagens, setImagens] = useState([]);
  const [imagemAmpliada, setImagemAmpliada] = useState(null);
  const [autorNome, setAutorNome] = useState(null);

  useEffect(() => {
    let cancelado = false;
    api
      .get(`/api/posts/${post.id}/imagens`)
      .then((res) => {
        if (!cancelado) setImagens(res.data.imagens ?? []);
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [post.id]);

  useEffect(() => {
    if (!post.autor) return undefined;
    let cancelado = false;
    api
      .get(`/api/${post.autor}/dados`)
      .then((res) => {
        if (!cancelado) setAutorNome(nomeExibicao(res.data));
      })
      .catch(() => {});
    return () => {
      cancelado = true;
    };
  }, [post.autor]);

  const dataFormatada = post.created_at
    ? new Date(post.created_at).toLocaleDateString("pt-BR")
    : null;

  return (
    <article className="rounded-xl border border-forest-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-forest-900">
            {post.titulo || "Sem título"}
          </h3>
          <div className="mt-1 space-y-2">
            {post.texto
              .split("\n")
              .filter((linha) => linha.trim() !== "")
              .map((linha, index) => (
                <p
                  key={index}
                  className="indent-[4ch] text-justify text-forest-800"
                >
                  {linha}
                </p>
              ))}
          </div>
        </div>

        {isAdmin && (
          <div className="flex shrink-0 gap-2">
            <button
              onClick={onEditar}
              title="Editar post"
              aria-label="Editar post"
              className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-forest-100 hover:text-forest-900"
            >
              <IconeEditar />
            </button>
            <button
              onClick={onApagar}
              title="Apagar post"
              aria-label="Apagar post"
              className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-red-100 hover:text-red-700"
            >
              <IconeApagar />
            </button>
          </div>
        )}
      </div>

      {imagens.length > 0 && (
        <div
          className={`mt-4 grid gap-2 ${imagens.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
        >
          {imagens.map((imagem) => (
            <button
              key={imagem.id}
              onClick={() => setImagemAmpliada(imagem)}
              className="overflow-hidden rounded-lg"
            >
              <img
                src={imagem.img_url}
                alt="Imagem do post"
                className="aspect-video w-full object-cover transition hover:opacity-90"
              />
            </button>
          ))}
        </div>
      )}

      <p className="mt-4 text-right text-xs text-forest-500">
        por: {autorNome ?? "..."} data: {dataFormatada}
      </p>

      {imagemAmpliada && (
        <Lightbox
          src={imagemAmpliada.img_url}
          alt="Imagem do post"
          onClose={() => setImagemAmpliada(null)}
        />
      )}
    </article>
  );
}
