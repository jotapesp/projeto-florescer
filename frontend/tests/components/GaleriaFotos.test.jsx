import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import GaleriaFotos from "../../src/components/GaleriaFotos";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

const fotos = [
  {
    id: 1,
    url_foto: "https://x/1.jpg",
    legenda: "Mutirão de plantio",
    cadastrado_por: "user-abc",
  },
  { id: 2, url_foto: "https://x/2.jpg", legenda: null, cadastrado_por: null },
];

describe("GaleriaFotos", () => {
  beforeEach(() => {
    // valor padrão pra qualquer teste que abra uma foto com cadastrado_por
    // (o Lightbox sempre dispara a busca de e-mail nesse caso); testes que
    // querem um e-mail específico usam mockResolvedValueOnce por cima.
    api.get.mockResolvedValue({ data: { email: "autor@teste.com" } });
  });

  it("mostra mensagem quando não há fotos", () => {
    render(<GaleriaFotos fotos={[]} />);
    expect(screen.getByText("Nenhuma foto encontrada.")).toBeInTheDocument();
  });

  it("renderiza uma miniatura por foto, com legenda quando houver", () => {
    render(<GaleriaFotos fotos={fotos} />);

    expect(screen.getByAltText("Mutirão de plantio")).toBeInTheDocument();
    expect(screen.getByAltText("Foto da galeria")).toBeInTheDocument();
    expect(screen.getByText("Mutirão de plantio")).toBeInTheDocument();
  });

  it("abre o lightbox ao clicar numa miniatura e fecha no X", async () => {
    render(<GaleriaFotos fotos={fotos} />);

    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByAltText("Mutirão de plantio"));
    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
  });

  it("repassa cadastrado_por da foto pro Lightbox buscar os dados de quem postou", async () => {
    api.get.mockResolvedValueOnce({
      data: { email: "ana@florescer.com", nome: null, sobrenome: null },
    });

    render(<GaleriaFotos fotos={fotos} />);
    await userEvent.click(screen.getByAltText("Mutirão de plantio"));

    expect(api.get).toHaveBeenCalledWith("/api/user-abc/dados");
    await waitFor(() =>
      expect(
        screen.getByText("Publicado por ana@florescer.com"),
      ).toBeInTheDocument(),
    );
  });

  it("em modoSelecao, clicar numa foto chama onSelecionar em vez de abrir o lightbox", async () => {
    const onSelecionar = vi.fn();
    render(
      <GaleriaFotos fotos={fotos} modoSelecao onSelecionar={onSelecionar} />,
    );

    await userEvent.click(screen.getByAltText("Mutirão de plantio"));

    expect(onSelecionar).toHaveBeenCalledWith(fotos[0]);
    expect(
      screen.queryByRole("button", { name: "Fechar" }),
    ).not.toBeInTheDocument();
  });
});
