import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import MapaTodasArvores from "../../src/components/MapaTodasArvores";
import { FIGUEIRAO } from "../../src/constants/localizacaoPadrao";
import { iconeArvoreViva, iconeArvoreMorta } from "../../src/utils/iconeLocalizacao";
import { renderComProvedores } from "../test-utils";

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children, center, zoom }) => (
    <div
      data-testid="map-container"
      data-center={JSON.stringify(center)}
      data-zoom={zoom}
    >
      {children}
    </div>
  ),
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: ({ children, position, interactive, icon }) => (
    <div
      data-testid="marker"
      data-position={JSON.stringify(position)}
      data-interactive={interactive !== false}
      data-icon-url={icon.options.iconUrl}
    >
      {children}
    </div>
  ),
  Popup: ({ children }) => <div data-testid="popup">{children}</div>,
  useMap: () => ({ setView: vi.fn(), fitBounds: vi.fn() }),
}));

describe("MapaTodasArvores", () => {
  it("mostra um pino não clicável em Figueirão quando nenhuma árvore tem localização", () => {
    renderComProvedores(
      <MapaTodasArvores
        arvores={[{ id: 1, especie: "Ypê", nome_crianca: "Ely" }]}
      />,
    );

    const marcadores = screen.getAllByTestId("marker");
    expect(marcadores).toHaveLength(1);
    expect(marcadores[0]).toHaveAttribute(
      "data-position",
      JSON.stringify(FIGUEIRAO),
    );
    expect(marcadores[0]).toHaveAttribute("data-interactive", "false");
    expect(screen.queryByTestId("popup")).not.toBeInTheDocument();
  });

  it("mostra um marcador por árvore com localização, com popup e link", () => {
    renderComProvedores(
      <MapaTodasArvores
        arvores={[
          {
            id: 5,
            especie: "Ypê Amarelo",
            nome_crianca: "Ely Jr.",
            url_foto_inicial: "https://exemplo.com/foto.jpg",
            latitude: -18.5,
            longitude: -53.6,
          },
        ]}
      />,
    );

    const marcador = screen.getByTestId("marker");
    expect(marcador).toHaveAttribute(
      "data-position",
      JSON.stringify([-18.5, -53.6]),
    );
    expect(screen.getByText("Ypê Amarelo")).toBeInTheDocument();
    expect(screen.getByText("Ely Jr.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir página" })).toHaveAttribute(
      "href",
      "/arvore/5",
    );
  });

  it("não gera marcador para árvores sem latitude/longitude", () => {
    renderComProvedores(
      <MapaTodasArvores
        arvores={[
          { id: 1, especie: "Ypê", nome_crianca: "Ely", latitude: null, longitude: null },
          {
            id: 2,
            especie: "Jatobá",
            nome_crianca: "Maria",
            latitude: -18.5,
            longitude: -53.6,
          },
        ]}
      />,
    );

    expect(screen.getAllByTestId("marker")).toHaveLength(1);
  });

  it("usa o ícone de árvore morta só para a árvore com status_viva false", () => {
    renderComProvedores(
      <MapaTodasArvores
        arvores={[
          {
            id: 1,
            especie: "Ypê",
            nome_crianca: "Ely",
            latitude: -18.5,
            longitude: -53.6,
            status_viva: true,
          },
          {
            id: 2,
            especie: "Jatobá",
            nome_crianca: "Maria",
            latitude: -18.6,
            longitude: -53.7,
            status_viva: false,
          },
        ]}
      />,
    );

    const marcadores = screen.getAllByTestId("marker");
    expect(marcadores[0]).toHaveAttribute(
      "data-icon-url",
      iconeArvoreViva.options.iconUrl,
    );
    expect(marcadores[1]).toHaveAttribute(
      "data-icon-url",
      iconeArvoreMorta.options.iconUrl,
    );
  });
});
