import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Lightbox from "../../src/components/Lightbox";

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
    render(<Lightbox src="https://x/foto.jpg" alt="Foto" onClose={onClose} />);

    await userEvent.click(screen.getByAltText("Foto"));
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.click(screen.getByAltText("Foto").parentElement);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("fecha ao apertar Esc", async () => {
    const onClose = vi.fn();
    render(<Lightbox src="https://x/foto.jpg" alt="Foto" onClose={onClose} />);

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });
});
