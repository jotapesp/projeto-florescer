import { Link } from "react-router-dom";
import { parseDataSegura } from "../utils/parseDataSegura";

export default function TreeCard({ arvore }) {
  const dataPlantio = arvore.data_plantio
    ? parseDataSegura(arvore.data_plantio).toLocaleDateString("pt-BR")
    : null;

  return (
    <Link
      to={`/arvore/${arvore.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-forest-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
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
          <div className="flex h-full w-full items-center justify-center text-forest-400">
            Sem foto
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <span className="text-xs font-semibold uppercase tracking-wide text-forest-500">
          {arvore.especie}
        </span>
        <h3 className="text-lg font-semibold text-forest-900">
          {arvore.nome_crianca}
        </h3>
        <p className="text-sm text-forest-700">{arvore.escola}</p>
        {arvore.comunidade && (
          <p className="text-sm text-forest-600">{arvore.comunidade}</p>
        )}
        {dataPlantio && (
          <p className="mt-auto pt-2 text-xs text-forest-500">
            Plantada em {dataPlantio}
          </p>
        )}
      </div>
    </Link>
  );
}
