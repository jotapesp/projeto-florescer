import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PainelHistorico from "../../src/components/PainelHistorico";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

describe("PainelHistorico", () => {
  it("usa o rótulo da etapa como título e mostra comentário/altura", () => {
    render(
      <PainelHistorico
        evento={{
          etapa: "estufa",
          comentario: "Já está com 40cm",
          altura: 40,
          data_evento: "2026-07-01T12:00:00",
        }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "Na estufa" })).toBeInTheDocument();
    expect(screen.getByText("Já está com 40cm")).toBeInTheDocument();
    expect(screen.getByText("40 cm")).toBeInTheDocument();
  });

  it("mostra a data do evento no dia certo quando vem sem hora (YYYY-MM-DD)", () => {
    // Regressão: data_evento vem do banco sem hora; parsear direto com
    // new Date() caía um dia pra trás em fusos atrás de UTC.
    render(
      <PainelHistorico
        evento={{ etapa: "estufa", data_evento: "2026-07-01" }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("01/07/2026")).toBeInTheDocument();
  });

  it("usa 'Atualização' como título quando a etapa não é reconhecida", () => {
    render(<PainelHistorico evento={{ etapa: null }} onClose={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Atualização" })).toBeInTheDocument();
  });

  it("só mostra 'Registrado em' quando a data difere da data do evento", () => {
    const { rerender } = render(
      <PainelHistorico
        evento={{
          etapa: "estufa",
          data_evento: "2026-07-01T12:00:00",
          data_atualizacao: "2026-07-10T12:00:00",
        }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Registrado em")).toBeInTheDocument();

    rerender(
      <PainelHistorico
        evento={{
          etapa: "estufa",
          data_evento: "2026-07-01T12:00:00",
          data_atualizacao: "2026-07-01T12:00:00",
        }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByText("Registrado em")).not.toBeInTheDocument();
  });

  it("resolve o e-mail de quem registrou (sem nome/sobrenome)", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "user@florescer.com", nome: null, sobrenome: null },
    });

    render(
      <PainelHistorico
        evento={{ etapa: "estufa", registrado_por: "user-9" }}
        onClose={vi.fn()}
      />,
    );

    expect(api.get).toHaveBeenCalledWith("/api/user-9/dados");
    await waitFor(() =>
      expect(screen.getByText("user@florescer.com")).toBeInTheDocument(),
    );
  });

  it("mostra nome e sobrenome de quem registrou quando ambos existem", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "user@florescer.com", nome: "João", sobrenome: "Pedro" },
    });

    render(
      <PainelHistorico
        evento={{ etapa: "estufa", registrado_por: "user-9" }}
        onClose={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByText("João Pedro")).toBeInTheDocument(),
    );
  });

  it("fecha ao clicar no X", async () => {
    const onClose = vi.fn();
    render(<PainelHistorico evento={{ etapa: "estufa" }} onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(onClose).toHaveBeenCalled();
  });
});
