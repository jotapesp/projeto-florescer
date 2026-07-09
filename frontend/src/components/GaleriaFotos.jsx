import { useState } from "react";
import Lightbox from "./Lightbox";

export default function GaleriaFotos({ fotos, modoSelecao = false, onSelecionar }) {
  const [fotoAmpliada, setFotoAmpliada] = useState(null);

  if (fotos.length === 0) {
    return <p className="text-forest-600">Nenhuma foto encontrada.</p>;
  }

  function handleClique(foto) {
    if (modoSelecao) {
      onSelecionar?.(foto);
      return;
    }
    setFotoAmpliada(foto);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {fotos.map((foto) => (
          <button
            key={foto.id}
            onClick={() => handleClique(foto)}
            className="overflow-hidden rounded-xl border border-forest-200 shadow-sm transition hover:shadow-md"
          >
            <img
              src={foto.url_foto}
              alt={foto.legenda || "Foto da galeria"}
              className="aspect-square w-full object-cover"
            />
            {foto.legenda && (
              <span className="block truncate px-2 py-1 text-left text-xs text-forest-600">
                {foto.legenda}
              </span>
            )}
          </button>
        ))}
      </div>

      {!modoSelecao && fotoAmpliada && (
        <Lightbox
          src={fotoAmpliada.url_foto}
          alt={fotoAmpliada.legenda || "Foto da galeria"}
          legenda={fotoAmpliada.legenda}
          cadastradoPor={fotoAmpliada.cadastrado_por}
          onClose={() => setFotoAmpliada(null)}
        />
      )}
    </>
  );
}
