import { useEffect, useState } from "react";
import api from "../services/api";
import { nomeExibicao } from "../utils/nomeExibicao";

export default function Lightbox({ src, alt, legenda, cadastradoPor, onClose }) {
  const [autor, setAutor] = useState(null);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!cadastradoPor) return undefined;

    let cancelado = false;
    api
      .get(`/api/${cadastradoPor}/dados`)
      .then((res) => {
        if (!cancelado) setAutor(nomeExibicao(res.data));
      })
      .catch(() => {});

    return () => {
      cancelado = true;
    };
  }, [cadastradoPor]);

  const temInfo = Boolean(legenda || autor);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <button
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
        aria-label="Fechar"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      >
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
            d="M6 18 18 6M6 6l12 12"
          />
        </svg>
      </button>

      <div
        className="flex max-h-full max-w-full flex-col items-center gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={src}
          alt={alt}
          className="max-h-[80vh] max-w-full rounded-lg object-contain"
        />

        {temInfo && (
          <div className="max-w-lg rounded-lg bg-white/10 px-4 py-3 text-center text-white">
            {legenda && <p className="text-sm">{legenda}</p>}
            {autor && (
              <p className="mt-1 text-xs text-forest-200">
                Publicado por {autor}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
