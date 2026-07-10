import { useState } from "react";
import Lightbox from "./Lightbox";
import PainelEventoInicial from "./PainelEventoInicial";
import PainelHistorico from "./PainelHistorico";

const ITENS_POR_LINHA = 3;

function formatarData(data) {
  return new Date(data).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function agruparEmLinhas(itens, porLinha) {
  const linhas = [];
  for (let i = 0; i < itens.length; i += porLinha) {
    linhas.push(itens.slice(i, i + porLinha));
  }
  return linhas;
}

function FotoMarco({ marco, tamanho, onAmpliar }) {
  if (!marco.foto) return null;

  return (
    <button
      onClick={() => onAmpliar(marco)}
      className="overflow-hidden rounded-xl border border-forest-200 shadow-sm transition hover:shadow-md"
    >
      <img
        src={marco.foto}
        alt={marco.comentario || "Foto de acompanhamento"}
        className={`${tamanho} object-cover`}
      />
    </button>
  );
}

function BolinhaMarco({ marco, onSelecionar, className = "" }) {
  return (
    <button
      onClick={() => onSelecionar(marco)}
      aria-label={`Ver detalhes: ${marco.comentario || formatarData(marco.data)}`}
      className={`group flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center ${className}`}
    >
      <span className="h-3 w-3 rounded-full bg-forest-600 transition group-hover:scale-125 group-hover:ring-4 group-hover:ring-forest-200" />
    </button>
  );
}

function MarcoDesktop({ marco, onAmpliar, onSelecionar }) {
  return (
    <div className="flex w-32 flex-col items-center text-center">
      <BolinhaMarco marco={marco} onSelecionar={onSelecionar} />
      <span className="mt-2 text-xs font-medium text-forest-500">
        {formatarData(marco.data)}
      </span>
      <div className="mt-2">
        <FotoMarco marco={marco} tamanho="h-28 w-28" onAmpliar={onAmpliar} />
      </div>
      {marco.comentario && (
        <p className="mt-2 text-xs text-forest-600">{marco.comentario}</p>
      )}
    </div>
  );
}

export default function Timeline({ marcos }) {
  const [fotoAmpliada, setFotoAmpliada] = useState(null);
  const [eventoSelecionado, setEventoSelecionado] = useState(null);

  if (marcos.length === 0) {
    return (
      <p className="text-forest-600">
        Ainda não há fotos de acompanhamento para esta árvore.
      </p>
    );
  }

  const linhas = agruparEmLinhas(marcos, ITENS_POR_LINHA);

  return (
    <>
      {/* Mobile: coluna única com linha vertical contínua */}
      <ol className="flex flex-col gap-8 md:hidden">
        {marcos.map((marco, index) => (
          <li key={marco.id} className="flex gap-4">
            <div className="flex flex-col items-center">
              <BolinhaMarco marco={marco} onSelecionar={setEventoSelecionado} />
              {index < marcos.length - 1 && (
                <span className="mt-1 w-px flex-1 bg-forest-300" />
              )}
            </div>
            <div className="flex flex-1 flex-col pb-2">
              <span className="text-xs font-medium text-forest-500">
                {formatarData(marco.data)}
              </span>
              <div className="mt-2">
                <FotoMarco
                  marco={marco}
                  tamanho="h-40 w-40"
                  onAmpliar={setFotoAmpliada}
                />
              </div>
              {marco.comentario && (
                <p className="mt-2 text-sm text-forest-600">
                  {marco.comentario}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>

      {/* Desktop: linhas horizontais que "dobram" graciosamente pra baixo */}
      <div className="hidden md:flex md:flex-col md:items-center md:gap-6">
        {linhas.map((linha, linhaIndex) => (
          <div key={linhaIndex} className="flex w-full flex-col items-center gap-6">
            <div className="flex w-full items-start justify-center">
              {linha.flatMap((marco, i) => [
                i > 0 && (
                  <span
                    key={`conector-${marco.id}`}
                    className="mt-1.5 h-px flex-1 bg-forest-300"
                  />
                ),
                <div key={marco.id} className="flex flex-none justify-center px-2">
                  <MarcoDesktop
                    marco={marco}
                    onAmpliar={setFotoAmpliada}
                    onSelecionar={setEventoSelecionado}
                  />
                </div>,
              ])}
            </div>

            {linhaIndex < linhas.length - 1 && (
              <span className="h-6 w-px bg-forest-300" />
            )}
          </div>
        ))}
      </div>

      {fotoAmpliada && (
        <Lightbox
          src={fotoAmpliada.foto}
          alt={fotoAmpliada.comentario || "Foto de acompanhamento"}
          onClose={() => setFotoAmpliada(null)}
        />
      )}

      {eventoSelecionado && eventoSelecionado.tipo === "inicial" && (
        <PainelEventoInicial
          arvore={eventoSelecionado}
          onClose={() => setEventoSelecionado(null)}
        />
      )}

      {eventoSelecionado && eventoSelecionado.tipo === "historico" && (
        <PainelHistorico
          evento={eventoSelecionado}
          onClose={() => setEventoSelecionado(null)}
        />
      )}
    </>
  );
}
