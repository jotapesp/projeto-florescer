import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PainelLocalizacaoManual from "../../src/components/PainelLocalizacaoManual";

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: ({ children, eventHandlers }) => (
    <div data-testid="marker">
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

function renderPainel(props = {}) {
  return render(
    <PainelLocalizacaoManual
      latitudeInicial={-18.5}
      longitudeInicial={-53.6}
      zoomInicial={15}
      onConfirmar={vi.fn()}
      onCancelar={vi.fn()}
      {...props}
    />,
  );
}

describe("PainelLocalizacaoManual", () => {
  it("mostra o título e a instrução", () => {
    renderPainel();

    expect(
      screen.getByText("Informar localização manualmente"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Arraste o pino até a localização correta."),
    ).toBeInTheDocument();
  });

  it("Cancelar chama onCancelar sem chamar onConfirmar", async () => {
    const onCancelar = vi.fn();
    const onConfirmar = vi.fn();
    renderPainel({ onCancelar, onConfirmar });

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCancelar).toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("Confirmar chama onConfirmar com a posição inicial quando o pino não foi arrastado", async () => {
    const onConfirmar = vi.fn();
    renderPainel({ onConfirmar });

    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledWith(-18.5, -53.6);
  });

  it("Confirmar usa a posição arrastada quando o pino é movido antes", async () => {
    const onConfirmar = vi.fn();
    renderPainel({ onConfirmar });

    await userEvent.click(screen.getByRole("button", { name: "simular-drag" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledWith(-19, -54);
  });

  it("fecha ao pressionar Escape", async () => {
    const onCancelar = vi.fn();
    renderPainel({ onCancelar });

    await userEvent.keyboard("{Escape}");

    expect(onCancelar).toHaveBeenCalled();
  });

  it("fecha ao clicar no fundo escurecido", async () => {
    const onCancelar = vi.fn();
    const { container } = renderPainel({ onCancelar });

    await userEvent.click(container.querySelector(".bg-black\\/60"));

    expect(onCancelar).toHaveBeenCalled();
  });

  it("não fecha ao clicar dentro do painel", async () => {
    const onCancelar = vi.fn();
    renderPainel({ onCancelar });

    await userEvent.click(
      screen.getByText("Informar localização manualmente"),
    );

    expect(onCancelar).not.toHaveBeenCalled();
  });
});
