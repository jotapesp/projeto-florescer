import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FileInput from "../../src/components/FileInput";

describe("FileInput", () => {
  it("mostra o label e o texto do botão", () => {
    render(
      <FileInput id="foto-teste" label="Foto do dia do plantio" value={null} onChange={vi.fn()} />,
    );

    expect(screen.getByText("Foto do dia do plantio")).toBeInTheDocument();
    expect(screen.getByText("Escolher foto")).toBeInTheDocument();
  });

  it("não mostra nome de arquivo quando value é null", () => {
    render(<FileInput id="foto-teste" label="Foto" value={null} onChange={vi.fn()} />);

    expect(screen.queryByText(/\.jpg|\.png/)).not.toBeInTheDocument();
  });

  it("mostra o nome do arquivo selecionado", () => {
    const arquivo = new File(["foto"], "plantio.jpg", { type: "image/jpeg" });
    render(<FileInput id="foto-teste" label="Foto" value={arquivo} onChange={vi.fn()} />);

    expect(screen.getByText("plantio.jpg")).toBeInTheDocument();
  });

  it("chama onChange com o arquivo escolhido via o label associado", async () => {
    const onChange = vi.fn();
    render(<FileInput id="foto-teste" label="Foto" value={null} onChange={onChange} />);

    const arquivo = new File(["foto"], "plantio.jpg", { type: "image/jpeg" });
    const input = document.querySelector('input[type="file"]');
    await userEvent.upload(input, arquivo);

    expect(onChange).toHaveBeenCalledWith(arquivo);
  });

  it("esconde o texto do rótulo quando mostrarRotulo é false, mas mantém o botão", () => {
    render(
      <FileInput
        id="foto-teste"
        label="Enviar nova foto"
        value={null}
        onChange={vi.fn()}
        mostrarRotulo={false}
      />,
    );

    expect(screen.queryByText("Enviar nova foto")).not.toBeInTheDocument();
    expect(screen.getByText("Escolher foto")).toBeInTheDocument();
  });

  it("o input real fica associado ao label estilizado (mesmo id/htmlFor)", () => {
    render(<FileInput id="foto-teste" label="Foto" value={null} onChange={vi.fn()} />);

    const input = document.querySelector('input[type="file"]');
    expect(input).toHaveAttribute("id", "foto-teste");
    expect(screen.getByText("Escolher foto").closest("label")).toHaveAttribute(
      "for",
      "foto-teste",
    );
  });
});
