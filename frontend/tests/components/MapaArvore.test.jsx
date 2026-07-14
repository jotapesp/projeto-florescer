import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import MapaArvore from "../../src/components/MapaArvore";
import { iconeArvoreViva, iconeArvoreMorta } from "../../src/utils/iconeLocalizacao";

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
  Marker: ({ children, position, icon }) => (
    <div
      data-testid="marker"
      data-position={JSON.stringify(position)}
      data-icon-url={icon.options.iconUrl}
    >
      {children}
    </div>
  ),
  useMap: () => ({ invalidateSize: vi.fn() }),
}));

describe("MapaArvore", () => {
  it("centraliza o mapa e posiciona o marcador na coordenada da árvore", () => {
    render(<MapaArvore latitude={-18.5} longitude={-53.6} />);

    expect(screen.getByTestId("map-container")).toHaveAttribute(
      "data-center",
      JSON.stringify([-18.5, -53.6]),
    );
    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-position",
      JSON.stringify([-18.5, -53.6]),
    );
    expect(screen.getByTestId("tile-layer")).toBeInTheDocument();
  });

  it("usa o ícone de árvore viva quando statusViva não é false", () => {
    render(<MapaArvore latitude={-18.5} longitude={-53.6} statusViva={true} />);

    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-icon-url",
      iconeArvoreViva.options.iconUrl,
    );
  });

  it("usa o ícone de árvore morta quando statusViva é false", () => {
    render(<MapaArvore latitude={-18.5} longitude={-53.6} statusViva={false} />);

    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-icon-url",
      iconeArvoreMorta.options.iconUrl,
    );
  });
});
