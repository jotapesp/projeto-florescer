import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Timeline from "../../src/components/Timeline";
import api from "../../src/services/api";
import {
  renderComProvedores,
  salvarUsuarioLogado,
  usuarioLogado,
} from "../test-utils";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

beforeEach(() => {
  api.get.mockResolvedValue({ data: {} });
});

function formatarDataEsperada(data) {
  return new Date(data).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

const marcos = [
  {
    id: "1",
    tipo: "inicial",
    data: "2026-01-10T12:00:00",
    foto: "https://x/plantio.jpg",
    comentario: "Dia do plantio",
    especie: "Ypê Amarelo",
    nome_crianca: "Ely",
  },
  {
    id: "2",
    tipo: "historico",
    data: "2026-02-15T12:00:00",
    foto: "https://x/crescimento.jpg",
    comentario: "Cresceu bastante",
    etapa: "estufa",
  },
];

const marcosQuatro = [
  { id: "1", tipo: "inicial", data: "2026-01-01T12:00:00", comentario: "Marco 1" },
  { id: "2", tipo: "historico", data: "2026-01-02T12:00:00", comentario: "Marco 2" },
  { id: "3", tipo: "historico", data: "2026-01-03T12:00:00", comentario: "Marco 3" },
  { id: "4", tipo: "historico", data: "2026-01-04T12:00:00", comentario: "Marco 4" },
];

const marcosSeis = [
  ...marcosQuatro,
  { id: "5", tipo: "historico", data: "2026-01-05T12:00:00", comentario: "Marco 5" },
  { id: "6", tipo: "historico", data: "2026-01-06T12:00:00", comentario: "Marco 6" },
];

describe("Timeline", () => {
  it("mostra mensagem quando não há marcos", () => {
    render(<Timeline marcos={[]} />);

    expect(
      screen.getByText("Ainda não há fotos de acompanhamento para esta árvore."),
    ).toBeInTheDocument();
  });

  it("renderiza cada marco com data formatada e comentário", () => {
    render(<Timeline marcos={marcos} />);

    // renderiza duas vezes (versão mobile + versão desktop, alternadas via CSS)
    expect(
      screen.getAllByText(formatarDataEsperada(marcos[0].data)),
    ).toHaveLength(2);
    expect(
      screen.getAllByText(formatarDataEsperada(marcos[1].data)),
    ).toHaveLength(2);
    expect(screen.getAllByText("Dia do plantio")).toHaveLength(2);
    expect(screen.getAllByText("Cresceu bastante")).toHaveLength(2);
  });

  it("com foto, mostra a foto e o comentário juntos num card estilo polaroid", () => {
    render(<Timeline marcos={marcos} />);

    const fotos = screen.getAllByAltText("Dia do plantio");
    const cardFoto = fotos[0].closest("button");

    expect(cardFoto).toHaveClass("border", "rounded-xl");
    // a legenda (comentário) fica dentro do mesmo card/botão da foto
    expect(cardFoto).toHaveTextContent("Dia do plantio");
  });

  it("limita a altura do comentário (com altura fixa, sem reticências) nos cards com e sem foto", () => {
    render(
      <Timeline
        marcos={[
          {
            id: "1",
            tipo: "inicial",
            data: "2026-01-01T12:00:00",
            foto: "https://x/foto.jpg",
            comentario: "Comentário com foto",
          },
          {
            id: "2",
            tipo: "historico",
            data: "2026-01-02T12:00:00",
            comentario: "Comentário sem foto",
          },
        ]}
      />,
    );

    expect(screen.getAllByText("Comentário com foto")[0]).toHaveClass(
      "overflow-hidden",
      "h-12",
    );
    expect(screen.getAllByText("Comentário sem foto")[0]).toHaveClass(
      "overflow-hidden",
      "h-12",
    );
    // sem line-clamp: não deve gerar reticências (...) em nenhum lugar.
    expect(screen.getAllByText("Comentário com foto")[0]).not.toHaveClass(
      "line-clamp-2",
    );
  });

  it("cards com e sem foto têm a mesma altura total", () => {
    render(
      <Timeline
        marcos={[
          {
            id: "1",
            tipo: "inicial",
            data: "2026-01-01T12:00:00",
            foto: "https://x/foto.jpg",
            comentario: "Com foto",
          },
          {
            id: "2",
            tipo: "historico",
            data: "2026-01-02T12:00:00",
            comentario: "Sem foto",
          },
        ]}
      />,
    );

    const areaDesktop = screen.getByTestId("timeline-desktop");
    const cardComFoto = within(areaDesktop)
      .getByAltText("Com foto")
      .closest("button");
    const cardSemFoto = within(areaDesktop)
      .getByText("Sem foto")
      .closest("div.border");

    // mesma classe de altura fixa nos dois — desktop usa h-44
    expect(cardComFoto).toHaveClass("h-44");
    expect(cardSemFoto).toHaveClass("h-44");
  });

  it("sem foto, mostra só um card com o comentário", () => {
    render(
      <Timeline
        marcos={[
          { id: "1", tipo: "inicial", data: "2026-01-01T12:00:00", comentario: "Sem foto ainda" },
        ]}
      />,
    );

    const cards = screen.getAllByText("Sem foto ainda");
    for (const card of cards) {
      expect(card.closest("div.border")).toHaveClass("rounded-xl", "border");
    }
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("sem foto e sem comentário, não renderiza nenhum card", () => {
    render(
      <Timeline
        marcos={[{ id: "1", tipo: "historico", data: "2026-01-01T12:00:00" }]}
      />,
    );

    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(document.querySelector(".border-forest-200")).not.toBeInTheDocument();
  });

  it("abre o lightbox ao clicar em uma foto e fecha ao clicar no X", async () => {
    render(<Timeline marcos={marcos} />);

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();

    const fotos = screen.getAllByAltText("Dia do plantio");
    await userEvent.click(fotos[0]);

    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
  });

  it("abre o painel de evento inicial ao clicar na bolinha do marco inicial", async () => {
    render(<Timeline marcos={marcos} />);

    const bolinhas = screen.getAllByRole("button", {
      name: "Ver detalhes: Dia do plantio",
    });
    await userEvent.click(bolinhas[0]);

    expect(
      screen.getByRole("heading", { name: "Árvore cadastrada" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Ypê Amarelo")).toBeInTheDocument();
  });

  it("abre o painel de histórico ao clicar na bolinha de um marco de acompanhamento", async () => {
    renderComProvedores(<Timeline marcos={marcos} />);

    const bolinhas = screen.getAllByRole("button", {
      name: "Ver detalhes: Cresceu bastante",
    });
    await userEvent.click(bolinhas[0]);

    expect(
      screen.getByRole("heading", { name: "Na estufa" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Comentário")).toBeInTheDocument();
  });

  it("pede confirmação antes de apagar o marco; cancelar não chama onApagarMarco nem fecha o popup", async () => {
    salvarUsuarioLogado(usuarioLogado());
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const onApagarMarco = vi.fn();
    const marcosComRegistrador = [
      marcos[0],
      { ...marcos[1], registrado_por: "user-1" },
    ];

    renderComProvedores(
      <Timeline marcos={marcosComRegistrador} onApagarMarco={onApagarMarco} />,
    );

    await userEvent.click(
      screen.getAllByRole("button", { name: "Ver detalhes: Cresceu bastante" })[0],
    );
    await userEvent.click(screen.getByRole("button", { name: "Apagar" }));

    expect(window.confirm).toHaveBeenCalled();
    expect(onApagarMarco).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Na estufa" }),
    ).toBeInTheDocument();
  });

  it("ao confirmar, chama onApagarMarco com o marco e fecha o popup", async () => {
    salvarUsuarioLogado(usuarioLogado());
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const onApagarMarco = vi.fn();
    const marcosComRegistrador = [
      marcos[0],
      { ...marcos[1], registrado_por: "user-1" },
    ];

    renderComProvedores(
      <Timeline marcos={marcosComRegistrador} onApagarMarco={onApagarMarco} />,
    );

    await userEvent.click(
      screen.getAllByRole("button", { name: "Ver detalhes: Cresceu bastante" })[0],
    );
    await userEvent.click(screen.getByRole("button", { name: "Apagar" }));

    expect(onApagarMarco).toHaveBeenCalledWith(
      expect.objectContaining({ id: "2", comentario: "Cresceu bastante" }),
    );
    expect(
      screen.queryByRole("heading", { name: "Na estufa" }),
    ).not.toBeInTheDocument();
  });

  it("no desktop, conecta a próxima linha a partir do último marco da linha, não do do meio", () => {
    // Regressão: com 4 marcos (linha 1 = marcos 1-3, linha 2 = marco 4), o
    // conector pra próxima linha tem que "descer" do marco 3 (último da
    // linha), não do marco 2 (do meio).
    render(<Timeline marcos={marcosQuatro} />);

    const conector = screen.getByTestId("conector-linha");
    expect(conector.parentElement).toHaveTextContent("Marco 3");
    expect(conector.parentElement).not.toHaveTextContent("Marco 2");
  });

  it("não mostra conector de próxima linha depois do último marco geral", () => {
    render(<Timeline marcos={marcosQuatro} />);

    // só existe 1 quebra de linha (linha1 -> linha2) com ITENS_POR_LINHA=3
    expect(screen.getAllByTestId("conector-linha")).toHaveLength(1);
  });

  it("no desktop, linhas ímpares (boustrophedon) renderizam em ordem visual invertida", () => {
    render(<Timeline marcos={marcosSeis} />);

    const linha1 = screen.getByTestId("timeline-linha-1");
    const textos = within(linha1)
      .getAllByText(/^Marco [4-6]$/)
      .map((el) => el.textContent);

    // linha 1 (ímpar) tem os marcos 4, 5, 6 — na ordem visual invertida,
    // o marco 6 (cronologicamente o último da linha) aparece primeiro no
    // DOM (mais à esquerda), e o marco 4 (o primeiro) por último (mais à
    // direita), continuando o zigue-zague a partir do marco 3.
    expect(textos).toEqual(["Marco 6", "Marco 5", "Marco 4"]);
  });

  it("no desktop, a linha 0 fica centralizada e as linhas seguintes se alinham na ponta certa", () => {
    render(<Timeline marcos={marcosSeis} />);

    expect(screen.getByTestId("timeline-linha-0")).toHaveClass("justify-center");
    expect(screen.getByTestId("timeline-linha-1")).toHaveClass("justify-end");
  });

  it("regressão: uma linha ímpar com um só marco fica alinhada à direita, não centralizada", () => {
    // Bug relatado: com 4 marcos, o marco 4 sozinho na linha 2 aparecia
    // centralizado, sem conectar visualmente com a linha vertical que descia
    // do marco 3 (que fica na ponta direita da linha 1).
    render(<Timeline marcos={marcosQuatro} />);

    expect(screen.getByTestId("timeline-linha-1")).toHaveClass("justify-end");
  });

  it("o conector pra próxima linha continua saindo do marco cronologicamente mais recente mesmo com a linha invertida", () => {
    render(<Timeline marcos={marcosSeis} />);

    const conectores = screen.getAllByTestId("conector-linha");
    expect(conectores).toHaveLength(1);
    expect(conectores[0].parentElement).toHaveTextContent("Marco 3");
  });

  it("fecha o painel de evento ao clicar no X", async () => {
    render(<Timeline marcos={marcos} />);

    const bolinhas = screen.getAllByRole("button", {
      name: "Ver detalhes: Dia do plantio",
    });
    await userEvent.click(bolinhas[0]);
    expect(
      screen.getByRole("heading", { name: "Árvore cadastrada" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(
      screen.queryByRole("heading", { name: "Árvore cadastrada" }),
    ).not.toBeInTheDocument();
  });
});
