import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Lightbox from "../../src/components/Lightbox";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

describe("Lightbox", () => {
  it("mostra a imagem ampliada", () => {
    render(<Lightbox src="https://x/foto.jpg" alt="Foto" onClose={vi.fn()} />);

    expect(screen.getByAltText("Foto")).toHaveAttribute(
      "src",
      "https://x/foto.jpg",
    );
  });

  it("fecha ao clicar no X", async () => {
    const onClose = vi.fn();
    render(<Lightbox src="https://x/foto.jpg" alt="Foto" onClose={onClose} />);

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("fecha ao clicar no fundo, mas não ao clicar na imagem", async () => {
    const onClose = vi.fn();
    const { container } = render(
      <Lightbox src="https://x/foto.jpg" alt="Foto" onClose={onClose} />,
    );

    await userEvent.click(screen.getByAltText("Foto"));
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(container.firstChild);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("fecha ao apertar Esc", async () => {
    const onClose = vi.fn();
    render(<Lightbox src="https://x/foto.jpg" alt="Foto" onClose={onClose} />);

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("não mostra nenhuma info quando legenda/cadastradoPor não são passados", () => {
    render(<Lightbox src="https://x/foto.jpg" alt="Foto" onClose={vi.fn()} />);

    expect(screen.queryByText(/Publicado por/)).not.toBeInTheDocument();
  });

  it("mostra a legenda quando fornecida", () => {
    render(
      <Lightbox
        src="https://x/foto.jpg"
        alt="Foto"
        legenda="Mutirão de plantio"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText("Mutirão de plantio")).toBeInTheDocument();
  });

  it("busca e mostra o e-mail de quem postou quando não há nome/sobrenome", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "ana@florescer.com", nome: null, sobrenome: null },
    });

    render(
      <Lightbox
        src="https://x/foto.jpg"
        alt="Foto"
        cadastradoPor="user-abc"
        onClose={vi.fn()}
      />,
    );

    expect(api.get).toHaveBeenCalledWith("/api/user-abc/dados");
    await waitFor(() =>
      expect(screen.getByText("Publicado por ana@florescer.com")).toBeInTheDocument(),
    );
  });

  it("mostra nome e sobrenome quando ambos existem", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "ana@florescer.com", nome: "Ana", sobrenome: "Silva" },
    });

    render(
      <Lightbox
        src="https://x/foto.jpg"
        alt="Foto"
        cadastradoPor="user-abc"
        onClose={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByText("Publicado por Ana Silva")).toBeInTheDocument(),
    );
  });

  it("mostra só o nome quando não há sobrenome", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "ana@florescer.com", nome: "Ana", sobrenome: null },
    });

    render(
      <Lightbox
        src="https://x/foto.jpg"
        alt="Foto"
        cadastradoPor="user-abc"
        onClose={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByText("Publicado por Ana")).toBeInTheDocument(),
    );
  });

  it("não quebra e não mostra autor quando a busca de e-mail falha", async () => {
    api.get.mockRejectedValueOnce(new Error("falhou"));

    render(
      <Lightbox
        src="https://x/foto.jpg"
        alt="Foto"
        cadastradoPor="user-abc"
        onClose={vi.fn()}
      />,
    );

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(screen.queryByText(/Publicado por/)).not.toBeInTheDocument();
  });
});
