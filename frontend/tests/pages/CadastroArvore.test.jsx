import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import CadastroArvore from "../../src/pages/CadastroArvore";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

function renderCadastro() {
  return render(
    <MemoryRouter initialEntries={["/cadastrar-arvore"]}>
      <AuthProvider>
        <Routes>
          <Route path="/cadastrar-arvore" element={<CadastroArvore />} />
          <Route path="/arvore/:id" element={<div>Página da árvore nova</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function preencherFormulario() {
  await userEvent.type(screen.getByLabelText("Espécie"), "Ypê Amarelo");
  await userEvent.type(screen.getByLabelText("Nome da criança guardiã"), "Ely Jr.");
  await userEvent.type(screen.getByLabelText("Escola"), "EE Milton Pinheiro");

  const arquivo = new File(["foto"], "plantio.jpg", { type: "image/jpeg" });
  const inputArquivo = document.querySelector('input[type="file"]');
  await userEvent.upload(inputArquivo, arquivo);
}

/**
 * jsdom não implementa corretamente a constraint validation de
 * `input[type=file][required]` (o `.files` é preenchido, mas
 * `validity.valid` continua `false`), então clicar no botão de submit real
 * fica bloqueado pela validação nativa do form antes do React ver o evento.
 * Disparar "submit" direto no form contorna essa limitação do ambiente de
 * teste (o app em um navegador real funciona normalmente).
 */
function submeterFormulario() {
  fireEvent.submit(document.querySelector("form"));
}

describe("CadastroArvore", () => {
  it("cadastra a árvore e navega para a página dela", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/arvores");
    expect(formData.get("especie")).toBe("Ypê Amarelo");
    expect(formData.get("nome_crianca")).toBe("Ely Jr.");
    expect(formData.get("escola")).toBe("EE Milton Pinheiro");
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Erro ao cadastrar" } },
    });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Erro ao cadastrar")).toBeInTheDocument(),
    );
  });
});
