import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import Login from "../../src/pages/Login";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={["/login"]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/perfil" element={<div>Perfil carregado</div>} />
          <Route path="/acesso-temporario" element={<div>Tela de acesso temporário</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("Login", () => {
  it("faz login com sucesso e navega para /perfil", async () => {
    api.post.mockResolvedValueOnce({
      data: {
        dados_usuario: { id: "1", email: "admin@florescer.com", role: "admin" },
      },
    });

    renderLogin();

    await userEvent.type(screen.getByLabelText("E-mail"), "admin@florescer.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha123");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() =>
      expect(screen.getByText("Perfil carregado")).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/api/auth/login", {
      email: "admin@florescer.com",
      password: "senha123",
    });
  });

  it("mostra mensagem de erro em credenciais inválidas", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Falha na autenticação: E-mail ou senha incorretos." } },
    });

    renderLogin();

    await userEvent.type(screen.getByLabelText("E-mail"), "a@b.com");
    await userEvent.type(screen.getByLabelText("Senha"), "errada");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Falha na autenticação: E-mail ou senha incorretos."),
      ).toBeInTheDocument(),
    );
    expect(screen.queryByText("Perfil carregado")).not.toBeInTheDocument();
  });

  it("linka pra tela de acesso temporário", async () => {
    renderLogin();

    await userEvent.click(
      screen.getByRole("link", { name: "Tem um código de acesso temporário? Acesse aqui" }),
    );

    expect(screen.getByText("Tela de acesso temporário")).toBeInTheDocument();
  });
});
