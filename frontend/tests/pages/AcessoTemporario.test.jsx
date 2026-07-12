import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AcessoTemporarioProvider } from "../../src/context/AcessoTemporarioContext";
import AcessoTemporario from "../../src/pages/AcessoTemporario";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={["/acesso-temporario"]}>
      <AcessoTemporarioProvider>
        <Routes>
          <Route path="/acesso-temporario" element={<AcessoTemporario />} />
          <Route path="/acesso-temporario/arvores" element={<div>Suas árvores</div>} />
        </Routes>
      </AcessoTemporarioProvider>
    </MemoryRouter>,
  );
}

describe("AcessoTemporario", () => {
  it("envia o token como query param e navega em caso de sucesso", async () => {
    api.post.mockResolvedValueOnce({ data: { id_responsavel: 7 } });

    renderPagina();
    await userEvent.type(
      screen.getByLabelText("Código de acesso"),
      "8f14e#a1b2c3d4",
    );
    await userEvent.click(screen.getByRole("button", { name: "Acessar" }));

    await waitFor(() =>
      expect(screen.getByText("Suas árvores")).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/api/auth/login/temporario", null, {
      params: { token: "8f14e#a1b2c3d4" },
    });
  });

  it("mostra mensagem de erro quando o token é inválido", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Token inválido ou expirado." } },
    });

    renderPagina();
    await userEvent.type(screen.getByLabelText("Código de acesso"), "token-errado");
    await userEvent.click(screen.getByRole("button", { name: "Acessar" }));

    expect(
      await screen.findByText("Token inválido ou expirado."),
    ).toBeInTheDocument();
  });
});
