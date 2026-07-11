import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PopupEditarVinculoPessoa from "../../src/components/PopupEditarVinculoPessoa";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderPopup(props = {}) {
  return render(
    <PopupEditarVinculoPessoa
      papel="monitor"
      aberto={true}
      usuarioId="user-1"
      linhaAtual={null}
      arvoresAtuais={[]}
      arvoresElegiveis={[]}
      pessoasDisponiveis={[]}
      onSucesso={vi.fn()}
      onFechar={vi.fn()}
      {...props}
    />,
  );
}

describe("PopupEditarVinculoPessoa", () => {
  it("não renderiza nada quando fechado", () => {
    const { container } = renderPopup({ aberto: false });

    expect(container).toBeEmptyDOMElement();
  });

  it("modo 'já tem vínculo': pré-preenche nome/código e árvores marcadas, sem seletor de caminho", () => {
    renderPopup({
      linhaAtual: { id: 5, nome: "Ana", cod_identificacao: "COD-5" },
      arvoresAtuais: [{ id: 1, nome_crianca: "Ely", especie: "Ypê" }],
      arvoresElegiveis: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê" },
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
      ],
    });

    expect(screen.getByLabelText("Nome")).toHaveValue("Ana");
    expect(screen.getByLabelText("Código de identificação (opcional)")).toHaveValue(
      "COD-5",
    );
    expect(
      screen.queryByLabelText("Vincular árvores agora"),
    ).not.toBeInTheDocument();

    const checkboxEly = screen.getByRole("checkbox", { name: /Ely - Ypê/ });
    const checkboxCesinha = screen.getByRole("checkbox", { name: /Cesinha/ });
    expect(checkboxEly).toBeChecked();
    expect(checkboxCesinha).not.toBeChecked();
  });

  it("modo 'já tem vínculo': confirmar envia nome/código/arvore_ids sincronizados", async () => {
    api.post.mockResolvedValueOnce({ data: { avisos: [] } });
    const onSucesso = vi.fn();
    renderPopup({
      linhaAtual: { id: 5, nome: "Ana", cod_identificacao: "COD-5" },
      arvoresAtuais: [{ id: 1, nome_crianca: "Ely", especie: "Ypê" }],
      arvoresElegiveis: [
        { id: 1, nome_crianca: "Ely", especie: "Ypê" },
        { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
      ],
      onSucesso,
    });

    // desmarca Ely, marca Cesinha - simula sincronização (remove uma, adiciona outra)
    await userEvent.click(screen.getByRole("checkbox", { name: /Ely - Ypê/ }));
    await userEvent.click(screen.getByRole("checkbox", { name: /Cesinha/ }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios/user-1/vinculos", {
        monitor: { nome: "Ana", cod_identificacao: "COD-5", arvore_ids: [2] },
      }),
    );
    expect(onSucesso).toHaveBeenCalledWith([]);
  });

  it("modo 'ainda não tem vínculo': mostra os 3 caminhos, padrão 'vincular agora'", () => {
    renderPopup();

    expect(screen.getByLabelText("Vincular árvores agora")).toBeChecked();
    expect(screen.getByLabelText("Associar mais tarde")).toBeInTheDocument();
    expect(screen.getByLabelText("Associar a um já cadastrado")).toBeInTheDocument();
  });

  it("caminho 'vincular agora': exige nome e envia arvore_ids", async () => {
    api.post.mockResolvedValueOnce({ data: { avisos: [] } });
    renderPopup({
      arvoresElegiveis: [{ id: 3, nome_crianca: "Bia", especie: "Ypê Branco" }],
    });

    expect(screen.getByRole("button", { name: "Confirmar" })).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Nome"), "Carlos");
    await userEvent.click(screen.getByRole("checkbox", { name: /Bia/ }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios/user-1/vinculos", {
        monitor: { nome: "Carlos", cod_identificacao: null, arvore_ids: [3] },
      }),
    );
  });

  it("caminho 'associar mais tarde': não mostra árvores e envia sem arvore_ids", async () => {
    api.post.mockResolvedValueOnce({ data: { avisos: [] } });
    renderPopup({
      arvoresElegiveis: [{ id: 3, nome_crianca: "Bia", especie: "Ypê Branco" }],
    });

    await userEvent.click(screen.getByLabelText("Associar mais tarde"));
    expect(screen.queryByText("Bia - Ypê Branco")).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Nome"), "Carlos");
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios/user-1/vinculos", {
        monitor: { nome: "Carlos", cod_identificacao: null },
      }),
    );
  });

  it("caminho 'associar a um já cadastrado': não exige nome, envia associar_existente_id", async () => {
    api.post.mockResolvedValueOnce({ data: { avisos: [] } });
    renderPopup({
      pessoasDisponiveis: [{ id: 8, nome: "Duda", cod_identificacao: null }],
    });

    await userEvent.click(screen.getByLabelText("Associar a um já cadastrado"));
    expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeDisabled();

    await userEvent.click(screen.getByText("Duda"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios/user-1/vinculos", {
        monitor: { associar_existente_id: 8 },
      }),
    );
  });

  it("mostra erro quando a API falha", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Falha ao vincular" } },
    });
    renderPopup({
      pessoasDisponiveis: [{ id: 8, nome: "Duda", cod_identificacao: null }],
    });

    await userEvent.click(screen.getByLabelText("Associar a um já cadastrado"));
    await userEvent.click(screen.getByText("Duda"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(await screen.findByText("Falha ao vincular")).toBeInTheDocument();
  });

  it("Cancelar chama onFechar sem chamar a API", async () => {
    const onFechar = vi.fn();
    renderPopup({ onFechar });

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onFechar).toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("fecha ao pressionar Escape", async () => {
    const onFechar = vi.fn();
    renderPopup({ onFechar });

    await userEvent.keyboard("{Escape}");

    expect(onFechar).toHaveBeenCalled();
  });
});
