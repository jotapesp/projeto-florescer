import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AcessoTemporarioProvider } from "../../src/context/AcessoTemporarioContext";
import ProtectedRouteTemporario from "../../src/components/ProtectedRouteTemporario";
import ArvoresResponsavel from "../../src/pages/ArvoresResponsavel";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const STORAGE_KEY = "florescer_acesso_temporario";

function salvarResponsavelLogado(responsavel) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(responsavel));
}

function renderPagina() {
  return render(
    <MemoryRouter initialEntries={["/acesso-temporario/arvores"]}>
      <AcessoTemporarioProvider>
        <Routes>
          <Route path="/acesso-temporario" element={<div>Tela de acesso</div>} />
          <Route
            path="/acesso-temporario/arvores"
            element={
              <ProtectedRouteTemporario>
                <ArvoresResponsavel />
              </ProtectedRouteTemporario>
            }
          />
        </Routes>
      </AcessoTemporarioProvider>
    </MemoryRouter>,
  );
}

describe("ArvoresResponsavel", () => {
  it("redireciona pra tela de acesso quando não está autenticado", () => {
    renderPagina();

    expect(screen.getByText("Tela de acesso")).toBeInTheDocument();
  });

  it("busca as árvores do responsável logado e mostra a lista", async () => {
    salvarResponsavelLogado({ id: 7 });
    api.get.mockResolvedValueOnce({
      data: {
        arvores: [
          { id: 1, nome_crianca: "Ely", especie: "Ypê", escola: "EE X" },
        ],
      },
    });

    renderPagina();

    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith("/api/arvores", {
        params: { id_responsavel_legal: 7 },
      }),
    );
    expect(await screen.findByText("Ely")).toBeInTheDocument();
  });

  it("Sair limpa a sessão e volta pra tela de acesso", async () => {
    salvarResponsavelLogado({ id: 7 });
    api.get.mockResolvedValueOnce({ data: { arvores: [] } });

    renderPagina();
    await waitFor(() => expect(api.get).toHaveBeenCalled());

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(screen.getByText("Tela de acesso")).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
