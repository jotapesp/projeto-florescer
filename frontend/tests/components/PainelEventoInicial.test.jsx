import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PainelEventoInicial from "../../src/components/PainelEventoInicial";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

const arvoreCompleta = {
  especie: "Ypê Amarelo",
  nome_cientifico: "Handroanthus albus",
  nome_crianca: "Ely",
  escola: "EE X",
  comunidade: "Comunidade da Aly",
  turma: "Pré I A - matutino",
  data_semeadura: "2026-05-01T12:00:00",
  data_plantio: "2026-09-15T12:00:00",
  local_destino: "Praça Central",
  latitude: -20.123456,
  longitude: -52.123456,
  cadastrado_por: "user-1",
  created_at: "2026-04-01T12:00:00",
};

describe("PainelEventoInicial", () => {
  it("mostra todos os campos preenchidos e resolve o e-mail de quem cadastrou (sem nome/sobrenome)", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "milton@florescer.com", nome: null, sobrenome: null },
    });

    render(<PainelEventoInicial arvore={arvoreCompleta} onClose={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Árvore cadastrada" })).toBeInTheDocument();
    expect(screen.getByText("Ypê Amarelo")).toBeInTheDocument();
    expect(screen.getByText("Handroanthus albus")).toBeInTheDocument();
    expect(screen.getByText("Pré I A - matutino")).toBeInTheDocument();
    expect(screen.getByText("Praça Central")).toBeInTheDocument();
    expect(screen.getByText("-20.123456, -52.123456")).toBeInTheDocument();

    expect(api.get).toHaveBeenCalledWith("/api/user-1/dados");
    await waitFor(() =>
      expect(screen.getByText("milton@florescer.com")).toBeInTheDocument(),
    );
  });

  it("mostra nome e sobrenome de quem cadastrou quando ambos existem", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "milton@florescer.com", nome: "Milton", sobrenome: "Pinheiro" },
    });

    render(<PainelEventoInicial arvore={arvoreCompleta} onClose={vi.fn()} />);

    await waitFor(() =>
      expect(screen.getByText("Milton Pinheiro")).toBeInTheDocument(),
    );
  });

  it("mostra semeadura/plantio no dia certo quando vêm sem hora (YYYY-MM-DD)", () => {
    // Regressão: data_semeadura/data_plantio vêm do banco sem hora; parsear
    // direto com new Date() caía um dia pra trás em fusos atrás de UTC.
    render(
      <PainelEventoInicial
        arvore={{
          especie: "Ypê",
          nome_crianca: "Ely",
          data_semeadura: "2026-05-01",
          data_plantio: "2026-09-15",
        }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("01/05/2026")).toBeInTheDocument();
    expect(screen.getByText("15/09/2026")).toBeInTheDocument();
  });

  it("esconde campos vazios em vez de mostrar 'não informado'", () => {
    render(
      <PainelEventoInicial
        arvore={{ especie: "Ypê", nome_crianca: "Ely" }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByText("Nome científico")).not.toBeInTheDocument();
    expect(screen.queryByText("Turma")).not.toBeInTheDocument();
    expect(screen.queryByText("Coordenadas")).not.toBeInTheDocument();
  });

  it("fecha ao clicar no X", async () => {
    const onClose = vi.fn();
    render(<PainelEventoInicial arvore={{ especie: "Ypê" }} onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalled();
  });
});
