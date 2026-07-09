import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import ProtectedRoute from "../../src/components/ProtectedRoute";
import { salvarUsuarioLogado, usuarioLogado } from "../test-utils";

function renderRota(rotaInicial) {
  return render(
    <MemoryRouter initialEntries={[rotaInicial]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<div>Tela de login</div>} />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <div>Conteúdo protegido</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  it("redireciona para /login quando não autenticado", () => {
    renderRota("/perfil");

    expect(screen.getByText("Tela de login")).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo protegido")).not.toBeInTheDocument();
  });

  it("renderiza o conteúdo quando autenticado", () => {
    salvarUsuarioLogado(usuarioLogado());

    renderRota("/perfil");

    expect(screen.getByText("Conteúdo protegido")).toBeInTheDocument();
  });
});
