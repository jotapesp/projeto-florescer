import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PainelMapa from "../../src/components/PainelMapa";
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

describe("PainelMapa", () => {
  it("mostra o título e o mapa com a coordenada correta", () => {
    render(
      <PainelMapa latitude={-18.5} longitude={-53.6} onClose={vi.fn()} />,
    );

    expect(screen.getByText("Localização da árvore")).toBeInTheDocument();
    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-position",
      JSON.stringify([-18.5, -53.6]),
    );
  });

  it("fecha ao clicar no X", async () => {
    const onClose = vi.fn();
    render(<PainelMapa latitude={-18.5} longitude={-53.6} onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("fecha ao clicar no fundo escurecido", async () => {
    const onClose = vi.fn();
    const { container } = render(
      <PainelMapa latitude={-18.5} longitude={-53.6} onClose={onClose} />,
    );

    await userEvent.click(container.querySelector(".bg-black\\/60"));
    expect(onClose).toHaveBeenCalled();
  });

  it("não fecha ao clicar dentro do painel", async () => {
    const onClose = vi.fn();
    render(<PainelMapa latitude={-18.5} longitude={-53.6} onClose={onClose} />);

    await userEvent.click(screen.getByText("Localização da árvore"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("fecha ao pressionar Escape", async () => {
    const onClose = vi.fn();
    render(<PainelMapa latitude={-18.5} longitude={-53.6} onClose={onClose} />);

    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  it("repassa statusViva pro ícone do marcador", () => {
    render(
      <PainelMapa
        latitude={-18.5}
        longitude={-53.6}
        statusViva={false}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-icon-url",
      iconeArvoreMorta.options.iconUrl,
    );
  });

  it("usa o ícone de árvore viva quando statusViva não é informado", () => {
    render(<PainelMapa latitude={-18.5} longitude={-53.6} onClose={vi.fn()} />);

    expect(screen.getByTestId("marker")).toHaveAttribute(
      "data-icon-url",
      iconeArvoreViva.options.iconUrl,
    );
  });
});
