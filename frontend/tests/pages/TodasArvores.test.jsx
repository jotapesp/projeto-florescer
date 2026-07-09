import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import TodasArvores from "../../src/pages/TodasArvores";
import api from "../../src/services/api";
import { renderComProvedores } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

describe("TodasArvores", () => {
  it("mostra as árvores retornadas pela API", async () => {
    api.get.mockResolvedValueOnce({
      data: { arvores: [{ id: 1, especie: "Ypê", nome_crianca: "Ely", escola: "EE X" }] },
    });

    renderComProvedores(<TodasArvores />);

    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith("/api/arvores");
  });

  it("mostra mensagem quando não há árvores cadastradas", async () => {
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });

    renderComProvedores(<TodasArvores />);

    await waitFor(() =>
      expect(
        screen.getByText("Nenhuma árvore cadastrada ainda."),
      ).toBeInTheDocument(),
    );
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.get.mockRejectedValueOnce(new Error("falhou"));

    renderComProvedores(<TodasArvores />);

    await waitFor(() =>
      expect(
        screen.getByText(/Não foi possível carregar as árvores/),
      ).toBeInTheDocument(),
    );
  });
});
