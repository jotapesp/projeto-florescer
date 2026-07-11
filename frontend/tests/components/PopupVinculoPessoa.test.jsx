import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PopupVinculoPessoa from "../../src/components/PopupVinculoPessoa";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function configurarApi({ arvores = [], pessoas = [] } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/api/arvores") return Promise.resolve({ data: { arvores } });
    if (url === "/api/monitores" || url === "/api/responsaveis")
      return Promise.resolve({ data: { dados: pessoas } });
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

function renderPopup(props = {}) {
  return render(
    <PopupVinculoPessoa
      papel="monitor"
      aberto={true}
      onConfirmar={vi.fn()}
      onFechar={vi.fn()}
      {...props}
    />,
  );
}

describe("PopupVinculoPessoa", () => {
  it("não renderiza nada quando fechado", () => {
    configurarApi();
    const { container } = renderPopup({ aberto: false });

    expect(container).toBeEmptyDOMElement();
  });

  it("busca árvores sem monitor e monitores disponíveis ao abrir", async () => {
    configurarApi({
      arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê" }],
    });

    renderPopup({ papel: "monitor" });

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/arvores", {
        params: { sem_monitor: true },
      }),
    );
    expect(api.get).toHaveBeenCalledWith("/api/monitores", {
      params: { disponivel: true },
    });
    expect(await screen.findByText("Ely - Ypê")).toBeInTheDocument();
  });

  it("busca árvores sem responsável e responsáveis disponíveis para o papel responsavel", async () => {
    configurarApi();

    renderPopup({ papel: "responsavel" });

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/arvores", {
        params: { sem_responsavel: true },
      }),
    );
    expect(api.get).toHaveBeenCalledWith("/api/responsaveis", {
      params: { disponivel: true },
    });
  });

  it("caminho 'vincular agora': marcar árvores e confirmar envia cod_identificacao e arvore_ids", async () => {
    configurarApi({
      arvores: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê" },
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
      ],
    });
    const onConfirmar = vi.fn();
    renderPopup({ onConfirmar });

    await screen.findByText("Ely - Ypê");
    await userEvent.type(
      screen.getByLabelText("Código de identificação (opcional)"),
      "COD-1",
    );
    await userEvent.click(screen.getByText("Ely - Ypê"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledWith({
      cod_identificacao: "COD-1",
      arvore_ids: [1],
    });
  });

  it("caminho 'associar mais tarde': confirmar envia só o código, sem arvore_ids", async () => {
    configurarApi();
    const onConfirmar = vi.fn();
    renderPopup({ onConfirmar });

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    await userEvent.click(screen.getByLabelText("Associar mais tarde"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledWith({ cod_identificacao: null });
  });

  it("caminho 'associar a um já cadastrado': confirmar fica desabilitado até escolher alguém", async () => {
    configurarApi({
      pessoas: [{ id: 5, nome: "Ana", cod_identificacao: "COD-5" }],
    });
    const onConfirmar = vi.fn();
    renderPopup({ onConfirmar });

    await userEvent.click(screen.getByLabelText("Associar a um já cadastrado"));

    expect(screen.getByRole("button", { name: "Confirmar" })).toBeDisabled();

    await userEvent.click(await screen.findByText("Ana (COD-5)"));

    expect(screen.getByRole("button", { name: "Confirmar" })).toBeEnabled();
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onConfirmar).toHaveBeenCalledWith({ associar_existente_id: 5 });
  });

  it("mostra 'Remover vínculo' só quando já existe um vínculo, e ele chama onConfirmar(null)", async () => {
    configurarApi();
    const onConfirmar = vi.fn();
    const { rerender } = renderPopup({ onConfirmar });

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(
      screen.queryByRole("button", { name: "Remover vínculo" }),
    ).not.toBeInTheDocument();

    rerender(
      <PopupVinculoPessoa
        papel="monitor"
        aberto={true}
        vinculoAtual={{ cod_identificacao: "COD-9", arvore_ids: [1] }}
        onConfirmar={onConfirmar}
        onFechar={vi.fn()}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Remover vínculo" }),
    );

    expect(onConfirmar).toHaveBeenCalledWith(null);
  });

  it("pré-preenche a partir de vinculoAtual com associar_existente_id", async () => {
    configurarApi({
      pessoas: [{ id: 7, nome: "Bia", cod_identificacao: null }],
    });

    renderPopup({ vinculoAtual: { associar_existente_id: 7 } });

    await waitFor(() =>
      expect(screen.getByLabelText("Associar a um já cadastrado")).toBeChecked(),
    );
  });

  it("Cancelar chama onFechar sem chamar onConfirmar", async () => {
    configurarApi();
    const onFechar = vi.fn();
    const onConfirmar = vi.fn();
    renderPopup({ onFechar, onConfirmar });

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onFechar).toHaveBeenCalled();
    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("fecha ao pressionar Escape", async () => {
    configurarApi();
    const onFechar = vi.fn();
    renderPopup({ onFechar });

    await userEvent.keyboard("{Escape}");

    expect(onFechar).toHaveBeenCalled();
  });

  it("mostra mensagem de erro se a busca falhar", async () => {
    api.get.mockRejectedValue(new Error("falhou"));
    renderPopup();

    expect(
      await screen.findByText("Não foi possível carregar as opções."),
    ).toBeInTheDocument();
  });
});
