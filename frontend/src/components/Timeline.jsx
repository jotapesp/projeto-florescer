import { useState } from "react";
import Lightbox from "./Lightbox";
import PainelEventoInicial from "./PainelEventoInicial";
import PainelHistorico from "./PainelHistorico";
import { parseDataSegura } from "../utils/parseDataSegura";

const ITENS_POR_LINHA = 3;

function formatarData(data) {
  return parseDataSegura(data).toLocaleDateString("pt-BR", {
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

function CardMarco({
  marco,
  alturaCard,
  alturaFoto,
  alturaTexto,
  tamanhoTexto,
  onAmpliar,
}) {
  // Com foto: card estilo polaroid (foto em cima, comentário como legenda
  // embaixo, dentro da mesma borda). Sem foto: só um card com o comentário.
  // Os dois usam a mesma altura total (alturaCard) pra ficarem do mesmo
  // tamanho, e o comentário é limitado por uma altura fixa (alturaTexto) —
  // sem reticências (line-clamp gerava um "..." que não se comportava bem
  // dentro do flex-col); o texto completo aparece ao clicar no marco (abre
  // o painel de detalhes).
  if (marco.foto) {
    return (
      <button
        onClick={() => onAmpliar(marco)}
        className={`flex w-full ${alturaCard} flex-col overflow-hidden rounded-xl border border-forest-200 bg-white text-left shadow-sm transition hover:shadow-md`}
      >
        <img
          src={marco.foto}
          alt={marco.comentario || "Foto de acompanhamento"}
          className={`w-full ${alturaFoto} shrink-0 object-cover`}
        />
        {marco.comentario && (
          <p
            className={`overflow-hidden ${alturaTexto} shrink-0 px-3 py-2 leading-tight ${tamanhoTexto} text-forest-600`}
          >
            {marco.comentario}
          </p>
        )}
      </button>
    );
  }

  if (marco.comentario) {
    return (
      <div
        className={`flex w-full ${alturaCard} flex-col justify-center rounded-xl border border-forest-200 bg-white p-3 shadow-sm`}
      >
        <p
          className={`overflow-hidden ${alturaTexto} shrink-0 leading-tight ${tamanhoTexto} text-forest-600`}
        >
          {marco.comentario}
        </p>
      </div>
    );
  }

  return null;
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
      <div className="mt-2 w-28">
        <CardMarco
          marco={marco}
          alturaCard="h-44"
          alturaFoto="h-28"
          alturaTexto="h-12"
          tamanhoTexto="text-[11px]"
          onAmpliar={onAmpliar}
        />
      </div>
    </div>
  );
}

export default function Timeline({ marcos, onEditarMarco, onApagarMarco }) {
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
              <div className="mt-2 w-40">
                <CardMarco
                  marco={marco}
                  alturaCard="h-56"
                  alturaFoto="h-40"
                  alturaTexto="h-12"
                  tamanhoTexto="text-xs"
                  onAmpliar={setFotoAmpliada}
                />
              </div>
            </div>
          </li>
        ))}
      </ol>

      {/* Desktop: linhas alternam a direção (boustrophedon) — linha 0 vai da
          esquerda pra direita, linha 1 da direita pra esquerda, e assim por
          diante, formando um caminho contínuo em zigue-zague. O conector pra
          próxima linha é sempre filho do marco cronologicamente mais recente
          da linha (que cai na ponta certa depois da inversão visual). */}
      <div
        data-testid="timeline-desktop"
        className="hidden md:flex md:flex-col md:items-center"
      >
        {linhas.map((linha, linhaIndex) => {
          const invertida = linhaIndex % 2 === 1;
          const linhaExibida = invertida ? [...linha].reverse() : linha;
          const idUltimoCronologico = linha[linha.length - 1].id;
          const justifyClasse =
            linhaIndex === 0
              ? "justify-center"
              : invertida
                ? "justify-end"
                : "justify-start";

          return (
            <div
              key={linhaIndex}
              data-testid={`timeline-linha-${linhaIndex}`}
              className={`flex w-full items-start ${justifyClasse}`}
            >
              {linhaExibida.flatMap((marco, i) => [
                i > 0 && (
                  <span
                    key={`conector-${marco.id}`}
                    className="mt-1.5 h-px flex-1 bg-forest-300"
                  />
                ),
                <div
                  key={marco.id}
                  className="flex flex-none flex-col items-center px-2"
                >
                  <MarcoDesktop
                    marco={marco}
                    onAmpliar={setFotoAmpliada}
                    onSelecionar={setEventoSelecionado}
                  />
                  {linhaIndex < linhas.length - 1 &&
                    marco.id === idUltimoCronologico && (
                      <span
                        data-testid="conector-linha"
                        className="mb-3 mt-6 h-12 w-px bg-forest-300"
                      />
                    )}
                </div>,
              ])}
            </div>
          );
        })}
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
          onEditar={() => {
            onEditarMarco?.(eventoSelecionado);
            setEventoSelecionado(null);
          }}
          onApagar={() => {
            const confirmado = window.confirm(
              "Tem certeza que deseja apagar este marco? Essa ação não pode ser desfeita.",
            );
            if (!confirmado) return;
            onApagarMarco?.(eventoSelecionado);
            setEventoSelecionado(null);
          }}
        />
      )}
    </>
  );
}
