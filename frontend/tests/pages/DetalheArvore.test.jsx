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

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: ({ children }) => <div data-testid="marker">{children}</div>,
  useMap: () => ({ invalidateSize: vi.fn() }),
}));

const arvore = {
  id: 1,
  especie: "Ypê Amarelo",
  nome_crianca: "Ely Jr.",
  escola: "Escola Estadual Milton Pinheiro",
  comunidade: "Comunidade da Aly",
  url_foto_inicial: "https://exemplo.com/foto.jpg",
  data_plantio: "2026-07-07T12:00:00",
  created_at: "2026-06-01T12:00:00",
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
          <Route path="/arvores" element={<div>Todas as árvores</div>} />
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
    expect(screen.getAllByText("Árvore cadastrada")).toHaveLength(2);
    expect(screen.getAllByText("40cm")).toHaveLength(2);
  });

  it("mostra apenas o marco inicial quando ainda não há histórico", async () => {
    configurarRespostasIniciais([]);

    renderDetalhe();

    await waitFor(() =>
      expect(screen.getAllByText("Árvore cadastrada")).toHaveLength(2),
    );
    expect(
      screen.queryByText("Ainda não há fotos de acompanhamento para esta árvore."),
    ).not.toBeInTheDocument();
  });

  it("mostra o marco inicial mesmo quando a árvore não tem foto (em semeadura)", async () => {
    configurarRespostasIniciais([], { ...arvore, url_foto_inicial: null });

    renderDetalhe();

    await waitFor(() =>
      expect(screen.getAllByText("Árvore cadastrada")).toHaveLength(2),
    );
    expect(
      screen.queryByText("Ainda não há fotos de acompanhamento para esta árvore."),
    ).not.toBeInTheDocument();
  });

  it("ordena o histórico por data_evento quando ela existe, não por data_atualizacao", async () => {
    // data_evento é anterior ao created_at da árvore — o marco de histórico
    // deve aparecer antes do marco inicial na timeline.
    configurarRespostasIniciais([
      {
        id: 2,
        comentario: "Semeadura retroativa",
        etapa: "semeadura",
        data_evento: "2026-01-01T12:00:00",
        data_atualizacao: "2026-08-01T12:00:00",
      },
    ]);

    renderDetalhe();

    await waitFor(() =>
      expect(screen.getAllByText("Semeadura retroativa")).toHaveLength(2),
    );

    const textosData = screen.getAllByText(/janeiro de 2026|junho de 2026/);
    // o primeiro texto de data encontrado no DOM deve ser o da semeadura
    // retroativa (janeiro), que vem antes do marco inicial (junho).
    expect(textosData[0]).toHaveTextContent("janeiro de 2026");
  });

  it("desempata data_evento igual usando a hora real de criação (data_atualizacao)", async () => {
    // Regressão: data_evento só tem data, sem hora — dois marcos no mesmo
    // dia empatavam na ordenação. Usa a hora de data_atualizacao (quando o
    // registro foi de fato criado) só pra desempatar, sem afetar a data
    // exibida ao usuário.
    configurarRespostasIniciais([
      {
        id: 10,
        comentario: "Registro da tarde",
        etapa: "estufa",
        data_evento: "2026-07-10",
        data_atualizacao: "2026-07-10T18:00:00",
      },
      {
        id: 11,
        comentario: "Registro da manhã",
        etapa: "estufa",
        data_evento: "2026-07-10",
        data_atualizacao: "2026-07-10T08:00:00",
      },
    ]);

    renderDetalhe();

    await waitFor(() =>
      expect(screen.getAllByText("Registro da tarde")).toHaveLength(2),
    );

    const comentarios = screen.getAllByText(/Registro da (manhã|tarde)/);
    expect(comentarios[0]).toHaveTextContent("Registro da manhã");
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

    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    const arquivo = new File(["foto"], "foto.jpg", { type: "image/jpeg" });
    const inputArquivo = document.querySelector('input[type="file"]');
    await userEvent.upload(inputArquivo, arquivo);
    await userEvent.type(
      screen.getByPlaceholderText(/já está com 40cm/),
      "Cresceu bastante",
    );
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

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

  it("pré-marca o status vivo do formulário de acompanhamento com o status_viva atual da árvore", async () => {
    salvarUsuarioLogado(usuarioLogado());
    configurarRespostasIniciais([], { ...arvore, status_viva: false });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    await userEvent.click(
      screen.getByRole("button", { name: "Adicionar foto de acompanhamento" }),
    );

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).not.toBeChecked();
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

  it("não mostra o ícone de localização quando a árvore não tem latitude/longitude", async () => {
    configurarRespostasIniciais([]);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(
      screen.queryByRole("button", { name: "Ver localização da árvore" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o ícone de localização e abre/fecha o mapa quando há latitude/longitude", async () => {
    configurarRespostasIniciais([], {
      ...arvore,
      latitude: -18.5,
      longitude: -53.6,
    });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());

    const botaoLocalizacao = screen.getByRole("button", {
      name: "Ver localização da árvore",
    });
    expect(botaoLocalizacao).toBeInTheDocument();

    await userEvent.click(botaoLocalizacao);

    expect(screen.getByText("Localização da árvore")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(screen.queryByText("Localização da árvore")).not.toBeInTheDocument();
  });

  it("mostra o ícone de árvore viva quando status_viva não é false", async () => {
    configurarRespostasIniciais([], { ...arvore, status_viva: true });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(screen.getByRole("img", { name: "Árvore viva" })).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "Árvore não sobreviveu" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o ícone de árvore morta quando status_viva é false", async () => {
    configurarRespostasIniciais([], { ...arvore, status_viva: false });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(
      screen.getByRole("img", { name: "Árvore não sobreviveu" }),
    ).toBeInTheDocument();
  });

  it("abre o formulário de edição pré-preenchido ao clicar no lápis do marco, e salva", async () => {
    const usuario = usuarioLogado();
    salvarUsuarioLogado(usuario);
    api.get.mockImplementation((url) => {
      if (url === "/api/arvore/1") {
        return Promise.resolve({ data: { arvore: [arvore] } });
      }
      if (url === "/api/arvore/1/historico") {
        return Promise.resolve({
          data: {
            historico: [
              {
                id: 5,
                comentario: "Cresceu bastante",
                etapa: "estufa",
                altura_cm: 40,
                registrado_por: usuario.id,
                data_evento: "2026-07-05",
                data_atualizacao: "2026-07-05T12:00:00",
              },
            ],
          },
        });
      }
      if (url === `/api/${usuario.id}/dados`) {
        return Promise.resolve({ data: { email: usuario.email } });
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    api.post.mockResolvedValueOnce({ data: { dados: { id: 5 } } });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    await userEvent.click(
      screen.getAllByRole("button", { name: /Ver detalhes: Cresceu bastante/ })[0],
    );

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(
      screen.getByRole("heading", { name: "Editar acompanhamento" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Etapa")).toHaveValue("estufa");
    expect(screen.getByPlaceholderText(/já está com 40cm/)).toHaveValue(
      "Cresceu bastante",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Salvar alterações" }),
    );

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/api/historico/5/editar",
        expect.any(FormData),
        expect.objectContaining({
          headers: { "Content-Type": "multipart/form-data" },
        }),
      ),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Editar acompanhamento" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("não mostra o lápis de editar o marco pra quem não registrou nem é admin", async () => {
    salvarUsuarioLogado(usuarioLogado({ id: "outro-user" }));
    configurarRespostasIniciais([
      {
        id: 5,
        comentario: "Cresceu bastante",
        etapa: "estufa",
        registrado_por: "user-1",
        data_atualizacao: "2026-07-05T12:00:00",
      },
    ]);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    await userEvent.click(
      screen.getAllByRole("button", { name: /Ver detalhes: Cresceu bastante/ })[0],
    );

    expect(
      screen.queryByRole("button", { name: "Editar" }),
    ).not.toBeInTheDocument();
  });

  it("não mostra o botão de remover árvore pra usuário comum", async () => {
    salvarUsuarioLogado(usuarioLogado());
    configurarRespostasIniciais([]);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    expect(
      screen.queryByRole("button", { name: "Remover árvore" }),
    ).not.toBeInTheDocument();
  });

  it("mostra o botão de remover árvore pro admin; cancelar não chama a API", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarRespostasIniciais([]);
    vi.spyOn(window, "confirm").mockReturnValue(false);

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    await userEvent.click(
      screen.getByRole("button", { name: "Remover árvore" }),
    );

    expect(window.confirm).toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("admin confirma remover árvore: chama a API e navega pra /arvores", async () => {
    salvarUsuarioLogado(usuarioLogado({ role: "admin" }));
    configurarRespostasIniciais([]);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.post.mockResolvedValueOnce({ data: { status: "Árvore 1 apagada" } });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    await userEvent.click(
      screen.getByRole("button", { name: "Remover árvore" }),
    );

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/arvore/1/apagar"),
    );
    expect(await screen.findByText("Todas as árvores")).toBeInTheDocument();
  });

  it("apaga o marco quando confirmado, e recarrega os dados da árvore", async () => {
    const usuario = usuarioLogado();
    salvarUsuarioLogado(usuario);
    vi.spyOn(window, "confirm").mockReturnValue(true);

    let historicoAtual = [
      {
        id: 5,
        comentario: "Cresceu bastante",
        etapa: "estufa",
        registrado_por: usuario.id,
        data_atualizacao: "2026-07-05T12:00:00",
      },
    ];
    api.get.mockImplementation((url) => {
      if (url === "/api/arvore/1") {
        return Promise.resolve({ data: { arvore: [arvore] } });
      }
      if (url === "/api/arvore/1/historico") {
        return Promise.resolve({ data: { historico: historicoAtual } });
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    api.post.mockImplementation((url) => {
      if (url === "/api/historico/5/apagar") {
        historicoAtual = [];
        return Promise.resolve({ data: { status: "Marco 5 apagado" } });
      }
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });

    renderDetalhe();

    await waitFor(() => expect(screen.getByText("Ely Jr.")).toBeInTheDocument());
    await userEvent.click(
      screen.getAllByRole("button", { name: /Ver detalhes: Cresceu bastante/ })[0],
    );
    await userEvent.click(screen.getByRole("button", { name: "Apagar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/historico/5/apagar"),
    );
    await waitFor(() =>
      expect(screen.queryAllByText("Cresceu bastante")).toHaveLength(0),
    );
  });
});
