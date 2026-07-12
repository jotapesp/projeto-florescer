import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormularioEnviarFoto from "../../src/components/FormularioEnviarFoto";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

async function preencherESubmeter({ comLegenda = true } = {}) {
  if (comLegenda) {
    await userEvent.type(
      screen.getByPlaceholderText(/Mutirão de plantio/),
      "Legenda de teste",
    );
  }

  const arquivo = new File(["foto"], "evento.jpg", { type: "image/jpeg" });
  const inputArquivo = document.querySelector('input[type="file"]');
  await userEvent.upload(inputArquivo, arquivo);

  // jsdom não valida corretamente input[type=file][required] no submit via
  // clique; disparar o submit direto no form contorna essa limitação (ver
  // docs/testes.md).
  fireEvent.submit(document.querySelector("form"));
}

describe("FormularioEnviarFoto", () => {
  it("envia a foto e chama onSucesso", async () => {
    const onSucesso = vi.fn();
    api.post.mockResolvedValueOnce({ data: { dados: { id: 1 } } });

    render(<FormularioEnviarFoto onSucesso={onSucesso} />);
    await preencherESubmeter();

    await waitFor(() => expect(onSucesso).toHaveBeenCalledOnce());

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/galeria");
    expect(formData.get("legenda")).toBe("Legenda de teste");
    expect(formData.get("foto")).toBeInstanceOf(File);
  });

  it("funciona sem legenda (campo opcional)", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 2 } } });

    render(<FormularioEnviarFoto onSucesso={vi.fn()} />);
    await preencherESubmeter({ comLegenda: false });

    await waitFor(() => expect(api.post).toHaveBeenCalledOnce());
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("legenda")).toBeNull();
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Erro ao enviar" } },
    });

    render(<FormularioEnviarFoto onSucesso={vi.fn()} />);
    await preencherESubmeter();

    await waitFor(() =>
      expect(screen.getByText("Erro ao enviar")).toBeInTheDocument(),
    );
  });

  it("chama onCancelar ao clicar em Cancelar", async () => {
    const onCancelar = vi.fn();
    render(<FormularioEnviarFoto onSucesso={vi.fn()} onCancelar={onCancelar} />);

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCancelar).toHaveBeenCalledOnce();
  });

  it("associa árvores selecionadas e envia arvore_ids junto no FormData", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        arvores: [
          { id: 1, nome_crianca: "Ely", especie: "Ypê" },
          { id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo" },
        ],
      },
    });
    api.post.mockResolvedValueOnce({ data: { dados: { id: 1 } } });

    render(<FormularioEnviarFoto onSucesso={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Associar à árvore" }));
    await screen.findByText("Ely - Ypê");
    await userEvent.click(screen.getByText("Ely - Ypê"));
    await userEvent.click(screen.getByText("Cesinha - Ypê Roxo"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(screen.getByText("2 árvore(s) selecionada(s)")).toBeInTheDocument();

    await preencherESubmeter();

    await waitFor(() => expect(api.post).toHaveBeenCalledOnce());
    const [, formData] = api.post.mock.calls[0];
    expect(formData.getAll("arvore_ids")).toEqual(["1", "2"]);
  });

  it("Remover limpa a seleção de árvores", async () => {
    api.get.mockResolvedValueOnce({
      data: { arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê" }] },
    });

    render(<FormularioEnviarFoto onSucesso={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Associar à árvore" }));
    await userEvent.click(await screen.findByText("Ely - Ypê"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    expect(screen.getByText("1 árvore(s) selecionada(s)")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    expect(
      screen.queryByText("1 árvore(s) selecionada(s)"),
    ).not.toBeInTheDocument();
  });

  it("Cancelar no popup não altera a seleção", async () => {
    api.get.mockResolvedValueOnce({
      data: { arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê" }] },
    });

    render(<FormularioEnviarFoto onSucesso={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Associar à árvore" }));
    await screen.findByText("Ely - Ypê");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(
      screen.queryByText(/árvore\(s\) selecionada\(s\)/),
    ).not.toBeInTheDocument();
  });
});
