import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PopupAssociarArvores from "../../src/components/PopupAssociarArvores";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderPopup(props = {}) {
  return render(
    <PopupAssociarArvores
      aberto={true}
      selecionados={[]}
      onConfirmar={vi.fn()}
      onFechar={vi.fn()}
      {...props}
    />,
  );
}

describe("PopupAssociarArvores", () => {
  it("não renderiza nada quando fechado", () => {
    const { container } = renderPopup({ aberto: false });

    expect(container).toBeEmptyDOMElement();
  });

  it("busca e lista todas as árvores (sem filtro), mostrando o nome da criança", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        arvores: [
          { id: 1, nome_crianca: "Ely", especie: "Ypê" },
          { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
        ],
      },
    });

    renderPopup();

    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/arvores"));
    expect(await screen.findByText("Ely - Ypê")).toBeInTheDocument();
    expect(screen.getByText("Cesinha - Ypê Roxo")).toBeInTheDocument();
  });

  it("pré-marca as árvores já selecionadas", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        arvores: [
          { id: 1, nome_crianca: "Ely", especie: "Ypê" },
          { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
        ],
      },
    });

    renderPopup({ selecionados: [2] });

    await screen.findByText("Ely - Ypê");
    expect(screen.getByRole("checkbox", { name: /Ely/ })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Cesinha/ })).toBeChecked();
  });

  it("Confirmar chama onConfirmar com os ids marcados", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        arvores: [
          { id: 1, nome_crianca: "Ely", especie: "Ypê" },
          { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
        ],
      },
    });
    const onConfirmar = vi.fn();
    renderPopup({ onConfirmar });

    await userEvent.click(await screen.findByText("Ely - Ypê"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledWith([1]);
  });

  it("Cancelar chama onFechar sem chamar onConfirmar", async () => {
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });
    const onFechar = vi.fn();
    const onConfirmar = vi.fn();
    renderPopup({ onFechar, onConfirmar });

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onFechar).toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("mostra mensagem quando não há árvores cadastradas", async () => {
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });

    renderPopup();

    expect(
      await screen.findByText("Nenhuma árvore cadastrada."),
    ).toBeInTheDocument();
  });

  it("mostra erro quando a busca falha", async () => {
    api.get.mockRejectedValueOnce(new Error("falhou"));

    renderPopup();

    expect(
      await screen.findByText("Não foi possível carregar as árvores."),
    ).toBeInTheDocument();
  });

  it("fecha ao pressionar Escape", async () => {
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });
    const onFechar = vi.fn();
    renderPopup({ onFechar });

    await userEvent.keyboard("{Escape}");

    expect(onFechar).toHaveBeenCalled();
  });
});
