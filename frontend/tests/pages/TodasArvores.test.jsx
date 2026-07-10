import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import TodasArvores from "../../src/pages/TodasArvores";
import api from "../../src/services/api";
import { renderComProvedores } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: ({ children }) => <div data-testid="marker">{children}</div>,
  Popup: ({ children }) => <div data-testid="popup">{children}</div>,
  useMap: () => ({ setView: vi.fn(), fitBounds: vi.fn() }),
}));

describe("TodasArvores", () => {
  it("mostra as árvores retornadas pela API e o mapa acima do grid", async () => {
    api.get.mockResolvedValueOnce({
      data: { arvores: [{ id: 1, especie: "Ypê", nome_crianca: "Ely", escola: "EE X" }] },
    });

    renderComProvedores(<TodasArvores />);

    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith("/api/arvores");
    expect(screen.getByTestId("map-container")).toBeInTheDocument();
  });

  it("mostra mensagem quando não há árvores cadastradas", async () => {
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });

    renderComProvedores(<TodasArvores />);

    await waitFor(() =>
      expect(
        screen.getByText("Nenhuma árvore cadastrada ainda."),
      ).toBeInTheDocument(),
    );
    expect(screen.getByTestId("map-container")).toBeInTheDocument();
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.get.mockRejectedValueOnce(new Error("falhou"));

    renderComProvedores(<TodasArvores />);

    await waitFor(() =>
      expect(
        screen.getByText(/Não foi possível carregar as árvores/),
      ).toBeInTheDocument(),
    );
    expect(screen.queryByTestId("map-container")).not.toBeInTheDocument();
  });
});
