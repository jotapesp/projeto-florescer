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

async function preencherCamposBasicos() {
  await userEvent.type(screen.getByLabelText("Espécie"), "Ypê Amarelo");
  await userEvent.type(screen.getByLabelText("Nome da criança guardiã"), "Ely Jr.");
  await userEvent.type(screen.getByLabelText("Escola"), "EE Milton Pinheiro");
}

async function preencherFormulario() {
  await preencherCamposBasicos();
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
  it("cadastra a árvore com foto e navega para a página dela", async () => {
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

  it("cadastra a árvore sem foto, só com data de semeadura preenchida", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 43 } } });

    renderCadastro();
    await preencherCamposBasicos();
    await userEvent.click(
      screen.getByLabelText("Não informar a data de semeadura agora"),
    );
    // userEvent.type não simula bem os segmentos de um input[type=date] no
    // jsdom; fireEvent.change é a forma confiável de mudar o valor aqui.
    fireEvent.change(screen.getByLabelText("Data de semeadura"), {
      target: { value: "2026-05-01" },
    });

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("foto")).toBeNull();
    expect(formData.get("data_semeadura")).toBe("2026-05-01");
  });

  it("bloqueia o envio quando foto, semeadura e plantio estão todos vazios", async () => {
    renderCadastro();
    await preencherCamposBasicos();

    submeterFormulario();

    expect(
      await screen.findByText(
        "Informe pelo menos uma foto, uma data de semeadura ou uma data de plantio.",
      ),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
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

describe("CadastroArvore - modo editar", () => {
  const arvoreExistente = {
    id: 7,
    especie: "Ypê Roxo",
    nome_crianca: "Maria",
    escola: "EE Z",
    comunidade: "",
    nome_cientifico: "",
    turma: "",
    local_destino: "",
    data_semeadura: null,
    data_plantio: "2026-09-10",
    url_foto_inicial: "https://exemplo.com/foto-atual.jpg",
  };

  function renderEdicao() {
    return render(
      <MemoryRouter initialEntries={["/arvore/7/editar"]}>
        <AuthProvider>
          <Routes>
            <Route
              path="/arvore/7/editar"
              element={
                <CadastroArvore
                  modo="editar"
                  arvoreInicial={arvoreExistente}
                  arvoreId={7}
                />
              }
            />
            <Route path="/arvore/:id" element={<div>Página da árvore</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
  }

  it("pré-preenche os campos com os dados atuais da árvore", () => {
    renderEdicao();

    expect(screen.getByLabelText("Espécie")).toHaveValue("Ypê Roxo");
    expect(screen.getByLabelText("Nome da criança guardiã")).toHaveValue("Maria");
    expect(screen.getByLabelText("Escola")).toHaveValue("EE Z");
    expect(screen.getByLabelText("Data de plantio")).toHaveValue("2026-09-10");
    expect(
      screen.getByRole("heading", { name: "Editar árvore" }),
    ).toBeInTheDocument();
    expect(screen.getByAltText("Foto atual da árvore")).toHaveAttribute(
      "src",
      "https://exemplo.com/foto-atual.jpg",
    );
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeInTheDocument();
  });

  it("envia as alterações para a rota de editar e navega para a árvore", async () => {
    api.post.mockResolvedValueOnce({ data: { mensagem: "ok" } });

    renderEdicao();
    await userEvent.clear(screen.getByLabelText("Nome da criança guardiã"));
    await userEvent.type(
      screen.getByLabelText("Nome da criança guardiã"),
      "Maria Clara",
    );

    fireEvent.submit(document.querySelector("form"));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore")).toBeInTheDocument(),
    );

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/arvore/7/editar");
    expect(formData.get("nome_crianca")).toBe("Maria Clara");
  });
});
