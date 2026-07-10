import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import DetalheArvore from "../../src/pages/DetalheArvore";
import api from "../../src/services/api";
import { salvarUsuarioLogado, usuarioLogado } from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const arvore = {
  id: 1,
  especie: "Ypê Amarelo",
  nome_crianca: "Ely Jr.",
  escola: "Escola Estadual Milton Pinheiro",
  comunidade: "Comunidade da Aly",
  url_foto_inicial: "https://exemplo.com/foto.jpg",
  data_plantio: "2026-07-07T12:00:00",
};

function configurarRespostasIniciais(historico = [], arvoreCustom = arvore) {
  api.get.mockImplementation((url) => {
    if (url === "/api/arvore/1") {
      return Promise.resolve({ data: { arvore: [arvoreCustom] } });
    }
    if (url === "/api/arvore/1/historico") {
      return Promise.resolve({ data: { historico } });
    }
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

function renderDetalhe() {
  return render(
    <MemoryRouter initialEntries={["/arvore/1"]}>
      <AuthProvider>
        <Routes>
          <Route path="/arvore/:id" element={<DetalheArvore />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("DetalheArvore", () => {
  it("mostra o cabeçalho da árvore e a linha do tempo com o histórico", async () => {
    configurarRespostasIniciais([
      {
        id: 1,
        url_foto: "https://x",
        comentario: "40cm",
        data_atualizacao: "2026-07-08T12:00:00",
      },
    ]);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(
      screen.getByText(/Escola Estadual Milton Pinheiro/),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Dia do plantio")).toHaveLength(2);
    expect(screen.getAllByText("40cm")).toHaveLength(2);
  });

  it("mostra apenas o marco do dia do plantio quando ainda não há histórico", async () => {
    configurarRespostasIniciais([]);

    renderDetalhe();

    await waitFor(() =>
      expect(screen.getAllByText("Dia do plantio")).toHaveLength(2),
    );
    expect(
      screen.queryByText("Ainda não há fotos de acompanhamento para esta árvore."),
    ).not.toBeInTheDocument();
  });

  it("não mostra o ícone de QR Code quando a árvore não tem url_qrcode", async () => {
    configurarRespostasIniciais([]);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(
      screen.queryByRole("button", { name: "Ver QR Code da árvore" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o ícone de QR Code e abre/fecha o lightbox com a imagem", async () => {
    configurarRespostasIniciais([], {
      ...arvore,
      url_qrcode: "https://exemplo.com/qrcode.jpg",
    });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());

    const botaoQrcode = screen.getByRole("button", {
      name: "Ver QR Code da árvore",
    });
    expect(botaoQrcode).toBeInTheDocument();

    await userEvent.click(botaoQrcode);

    expect(
      screen.getByAltText("QR Code da árvore de Ely Jr."),
    ).toHaveAttribute("src", "https://exemplo.com/qrcode.jpg");

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(
      screen.queryByAltText("QR Code da árvore de Ely Jr."),
    ).not.toBeInTheDocument();
  });

  it("não mostra o botão de adicionar foto para visitante anônimo", async () => {
    configurarRespostasIniciais([]);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(
      screen.queryByRole("button", { name: "Adicionar foto de acompanhamento" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o botão de adicionar foto para usuário logado e envia o formulário", async () => {
    salvarUsuarioLogado(usuarioLogado());
    configurarRespostasIniciais([]);
    api.post.mockResolvedValueOnce({ data: { dados: { id: 99 } } });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());

    await userEvent.click(
      screen.getByRole("button", { name: "Adicionar foto de acompanhamento" }),
    );

    const arquivo = new File(["foto"], "foto.jpg", { type: "image/jpeg" });
    const inputArquivo = document.querySelector('input[type="file"]');
    await userEvent.upload(inputArquivo, arquivo);
    await userEvent.type(
      screen.getByPlaceholderText(/já está com 40cm/),
      "Cresceu bastante",
    );
    await userEvent.click(screen.getByRole("button", { name: "Enviar foto" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/api/arvore/1/historico",
        expect.any(FormData),
        expect.objectContaining({
          headers: { "Content-Type": "multipart/form-data" },
        }),
      ),
    );
  });
});
