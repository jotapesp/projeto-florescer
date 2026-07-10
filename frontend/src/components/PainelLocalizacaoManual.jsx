import { useEffect, useState } from "react";
import MapaLocalizacaoManual from "./MapaLocalizacaoManual";

export default function PainelLocalizacaoManual({
  latitudeInicial,
  longitudeInicial,
  zoomInicial,
  onConfirmar,
  onCancelar,
}) {
  const [posicaoAtual, setPosicaoAtual] = useState([
    latitudeInicial,
    longitudeInicial,
  ]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onCancelar();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancelar]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onCancelar}
    >
      <div
        className="flex h-[60vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-4 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-forest-900">
            Informar localização manualmente
          </h2>
          <button
            onClick={onCancelar}
            aria-label="Fechar"
            className="flex h-8 w-8 items-center justify-center rounded-full text-forest-500 transition hover:bg-forest-100 hover:text-forest-900"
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
        </div>

        <p className="mb-3 text-sm text-forest-600">
          Arraste o pino até a localização correta.
        </p>

        <div className="isolate flex-1 overflow-hidden rounded-lg">
          <MapaLocalizacaoManual
            latitudeInicial={latitudeInicial}
            longitudeInicial={longitudeInicial}
            zoom={zoomInicial}
            onMover={(lat, lng) => setPosicaoAtual([lat, lng])}
          />
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancelar}
            className="rounded-lg border border-forest-300 px-4 py-2 font-semibold text-forest-700 transition hover:bg-forest-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onConfirmar(posicaoAtual[0], posicaoAtual[1])}
            className="rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600"
          >
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
