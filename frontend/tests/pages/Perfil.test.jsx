import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import ProtectedRoute from "../../src/components/ProtectedRoute";
import Perfil from "../../src/pages/Perfil";
import api from "../../src/services/api";
import { salvarUsuarioLogado, usuarioLogado } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderPerfil() {
  return render(
    <MemoryRouter initialEntries={["/perfil"]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Tela de login</div>} />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <Perfil />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("Perfil - visão admin", () => {
  it("mostra a listagem de árvores e o botão pra abrir o painel de cadastro", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin", email: "admin@florescer.com" }));
    api.get.mockResolvedValueOnce({
      data: { arvores: [{ id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" }] },
    });

    renderPerfil();

    await waitFor(() => expect(screen.getByText("Ely")).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith("/api/arvores");

    const botaoAbrir = screen.getByRole("button", { name: "+ Cadastrar usuário" });
    await userEvent.click(botaoAbrir);

    expect(screen.getByLabelText("E-mail")).toBeInTheDocument();
    expect(screen.getByLabelText("Senha")).toBeInTheDocument();
  });

  it("cadastra um novo usuário pelo painel", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });
    api.post.mockResolvedValueOnce({
      data: { mensagem: "Usuário novo@florescer.com cadastrado com sucesso!" },
    });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await userEvent.click(screen.getByRole("button", { name: "+ Cadastrar usuário" }));

    await userEvent.type(screen.getByLabelText("E-mail"), "novo@florescer.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha123");
    await userEvent.click(screen.getByRole("button", { name: "Cadastrar" }));

    await waitFor(() =>
      expect(
        screen.getByText("Usuário novo@florescer.com cadastrado com sucesso!"),
      ).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/api/admin/usuarios", {
      email: "novo@florescer.com",
      password: "senha123",
      role: "user",
    });
  });

  it("fecha o painel ao clicar no X", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await userEvent.click(screen.getByRole("button", { name: "+ Cadastrar usuário" }));
    const painel = screen.getByLabelText("E-mail").closest("aside");
    expect(painel).toHaveAttribute("aria-hidden", "false");

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(painel).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Perfil - visão usuário comum", () => {
  it("mostra apenas as árvores cadastradas pelo próprio usuário", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "user-77", role: "user" }));
    api.get.mockResolvedValueOnce({
      data: { arvores: [{ id: 2, nome_crianca: "Cesinha", especie: "Ypê Roxo", escola: "EE Y" }] },
    });

    renderPerfil();

    expect(screen.getByText("Árvores que você cadastrou")).toBeInTheDocument();
    expect(screen.queryByText("Cadastrar novo usuário")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Cesinha")).toBeInTheDocument());
    expect(api.get).toHaveBeenCalledWith("/api/arvores", {
      params: { cadastrado_por: "user-77" },
    });
  });
});

describe("Perfil - logout", () => {
  it("sai e redireciona para /login", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "user" }));
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });

    renderPerfil();
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(screen.getByText("Tela de login")).toBeInTheDocument();
  });
});
