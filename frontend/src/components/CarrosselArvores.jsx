import { useRef } from "react";
import { Link } from "react-router-dom";

function IconeSeta({ direita }) {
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
        d={direita ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"}
      />
    </svg>
  );
}

function TreeCardCompacto({ arvore }) {
  return (
    <Link
      to={`/arvore/${arvore.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-forest-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
    >
      <div className="aspect-square w-full overflow-hidden bg-forest-100">
        {arvore.url_foto_inicial ? (
          <img
            src={arvore.url_foto_inicial}
            alt={`Árvore de ${arvore.nome_crianca}`}
            className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${
              arvore.status_viva === false ? "grayscale" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-forest-400">
            Sem foto
          </div>
        )}
      </div>
      <div className="flex flex-col gap-0.5 p-2">
        <h3 className="truncate text-sm font-semibold text-forest-900">
          {arvore.nome_crianca}
        </h3>
        <span className="truncate text-xs text-forest-500">
          {arvore.especie}
        </span>
      </div>
    </Link>
  );
}

export default function CarrosselArvores({ arvores }) {
  const trilhoRef = useRef(null);

  function rolar(direcao) {
    trilhoRef.current?.scrollBy({ left: direcao * 176, behavior: "smooth" });
  }

  if (arvores.length === 0) {
    return (
      <p className="text-center text-forest-600">
        Nenhuma árvore cadastrada ainda.
      </p>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => rolar(-1)}
        aria-label="Rolar carrossel para trás"
        title="Anteriores"
        className="absolute left-0 top-1/2 z-10 -translate-x-2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-forest-700 shadow-md transition hover:bg-forest-100"
      >
        <IconeSeta />
      </button>

      <div
        ref={trilhoRef}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 py-1"
      >
        {arvores.map((arvore) => (
          <div key={arvore.id} className="w-40 shrink-0 snap-start">
            <TreeCardCompacto arvore={arvore} />
          </div>
        ))}
      </div>

      <button
        onClick={() => rolar(1)}
        aria-label="Rolar carrossel para frente"
        title="Próximas"
        className="absolute right-0 top-1/2 z-10 -translate-y-1/2 translate-x-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-forest-700 shadow-md transition hover:bg-forest-100"
      >
        <IconeSeta direita />
      </button>
    </div>
  );
}
