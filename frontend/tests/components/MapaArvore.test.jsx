import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import MapaArvore from "../../src/components/MapaArvore";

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
  Marker: ({ children, position }) => (
    <div data-testid="marker" data-position={JSON.stringify(position)}>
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
});
