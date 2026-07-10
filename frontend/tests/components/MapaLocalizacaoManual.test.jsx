import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MapaLocalizacaoManual from "../../src/components/MapaLocalizacaoManual";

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
  Marker: ({ children, position, draggable, eventHandlers }) => (
    <div
      data-testid="marker"
      data-position={JSON.stringify(position)}
      data-draggable={draggable}
    >
      <button
        onClick={() =>
          eventHandlers.dragend({
            target: { getLatLng: () => ({ lat: -19, lng: -54 }) },
          })
        }
      >
        simular-drag
      </button>
      {children}
    </div>
  ),
  useMap: () => ({ invalidateSize: vi.fn() }),
}));

describe("MapaLocalizacaoManual", () => {
  it("centraliza o mapa e posiciona o marcador arrastável na coordenada inicial", () => {
    render(
      <MapaLocalizacaoManual
        latitudeInicial={-18.5}
        longitudeInicial={-53.6}
        zoom={15}
        onMover={vi.fn()}
      />,
    );

    expect(screen.getByTestId("map-container")).toHaveAttribute(
      "data-center",
      JSON.stringify([-18.5, -53.6]),
    );
    expect(screen.getByTestId("map-container")).toHaveAttribute(
      "data-zoom",
      "15",
    );
    const marcador = screen.getByTestId("marker");
    expect(marcador).toHaveAttribute(
      "data-position",
      JSON.stringify([-18.5, -53.6]),
    );
    expect(marcador).toHaveAttribute("data-draggable", "true");
  });

  it("chama onMover com as novas coordenadas ao soltar o arrasto", async () => {
    const onMover = vi.fn();
    render(
      <MapaLocalizacaoManual
        latitudeInicial={-18.5}
        longitudeInicial={-53.6}
        zoom={15}
        onMover={onMover}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "simular-drag" }));

    expect(onMover).toHaveBeenCalledWith(-19, -54);
  });
});
