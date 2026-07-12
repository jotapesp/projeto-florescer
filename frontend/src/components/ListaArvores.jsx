import { Link } from "react-router-dom";

export default function ListaArvores({ arvores }) {
  if (arvores.length === 0) {
    return <p className="text-forest-600">Nenhuma árvore encontrada.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-forest-100 rounded-xl border border-forest-200 bg-white">
      {arvores.map((arvore) => (
        <li key={arvore.id}>
          <Link
            to={`/arvore/${arvore.id}`}
            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-forest-50"
          >
            <div>
              <p className="font-medium text-forest-900">
                {arvore.nome_crianca}
              </p>
              <p className="text-sm text-forest-600">
                {arvore.especie} · {arvore.escola}
              </p>
            </div>
            <span className="text-sm text-forest-500">Ver →</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
