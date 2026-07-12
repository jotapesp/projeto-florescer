import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GerarTokenResponsavel from "../../src/components/GerarTokenResponsavel";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

describe("GerarTokenResponsavel", () => {
  it("busca responsáveis sem token e mostra a lista", async () => {
    api.get.mockResolvedValueOnce({
      data: { dados: [{ id: 8, nome: "Ana", cod_identificacao: "COD-8" }] },
    });

    render(<GerarTokenResponsavel />);

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/responsaveis", {
        params: { sem_token: true },
      }),
    );
    expect(await screen.findByText("Ana")).toBeInTheDocument();
    expect(screen.getByText(/COD-8/)).toBeInTheDocument();
  });

  it("mostra mensagem quando não há responsáveis sem token", async () => {
    api.get.mockResolvedValueOnce({ data: { dados: [] } });

    render(<GerarTokenResponsavel />);

    expect(
      await screen.findByText("Nenhum responsável sem token de acesso no momento."),
    ).toBeInTheDocument();
  });

  it("gera o token, mostra o resultado e remove o responsável da lista", async () => {
    api.get.mockResolvedValueOnce({
      data: {
        dados: [
          { id: 8, nome: "Ana", cod_identificacao: null },
          { id: 9, nome: "Bia", cod_identificacao: null },
        ],
      },
    });
    api.post.mockResolvedValueOnce({
      data: { token_temporario: "8f14e#a1b2c3d4", expira_em: "19-7-2026-14:16" },
    });

    render(<GerarTokenResponsavel />);
    await screen.findByText("Ana");

    const botoesGerar = screen.getAllByRole("button", { name: "Gerar token" });
    await userEvent.click(botoesGerar[0]);

    await waitFor(() =>
      expect(screen.getByText("8f14e#a1b2c3d4")).toBeInTheDocument(),
    );
    expect(
      screen.getByText("Token gerado pra Ana (expira em 19-7-2026-14:16):"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Ana")).not.toBeInTheDocument();
    expect(screen.getByText("Bia")).toBeInTheDocument();

    const formData = api.post.mock.calls[0][1];
    expect(formData.get("id_responsavel")).toBe("8");
    expect(formData.get("id_arvore")).toBeNull();
  });

  it("mostra erro se a geração do token falhar", async () => {
    api.get.mockResolvedValueOnce({
      data: { dados: [{ id: 8, nome: "Ana", cod_identificacao: null }] },
    });
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Falha ao gerar token" } },
    });

    render(<GerarTokenResponsavel />);
    await userEvent.click(await screen.findByRole("button", { name: "Gerar token" }));

    expect(await screen.findByText("Falha ao gerar token")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
  });

  it("mostra erro se a busca da lista falhar", async () => {
    api.get.mockRejectedValueOnce(new Error("falhou"));

    render(<GerarTokenResponsavel />);

    expect(
      await screen.findByText("Não foi possível carregar os responsáveis."),
    ).toBeInTheDocument();
  });
});
