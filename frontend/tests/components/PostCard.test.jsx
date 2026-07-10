import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PostCard from "../../src/components/PostCard";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn() },
}));

const post = {
  id: 5,
  autor: "user-1",
  titulo: "Mutirão de plantio",
  texto: "Mutirão de plantio na escola",
  created_at: "2026-07-01T12:00:00",
};

function configurarApi({ imagens = [], email = "autor@florescer.com" } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/api/posts/5/imagens") {
      return Promise.resolve({ data: { imagens } });
    }
    if (url === "/api/user-1/email") {
      return Promise.resolve({ data: { email } });
    }
    return Promise.reject(new Error(`URL inesperada: ${url}`));
  });
}

describe("PostCard", () => {
  it("mostra o título e o texto do post e busca as imagens dele", async () => {
    configurarApi({ imagens: [{ id: 1, img_url: "https://x/1.jpg" }] });

    render(<PostCard post={post} isAdmin={false} />);

    expect(
      screen.getByRole("heading", { name: "Mutirão de plantio" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Mutirão de plantio na escola")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/posts/5/imagens");
    await waitFor(() =>
      expect(screen.getByAltText("Imagem do post")).toBeInTheDocument(),
    );
  });

  it("mostra 'Sem título' quando o post não tem título", async () => {
    configurarApi({ imagens: [] });

    render(<PostCard post={{ ...post, titulo: null }} isAdmin={false} />);

    expect(
      screen.getByRole("heading", { name: "Sem título" }),
    ).toBeInTheDocument();
  });

  it("não mostra nenhuma imagem quando o post não tem", async () => {
    configurarApi({ imagens: [] });

    render(<PostCard post={post} isAdmin={false} />);

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(screen.queryByAltText("Imagem do post")).not.toBeInTheDocument();
  });

  it("mostra 'por: <e-mail> data: <data>' alinhado à direita no final do card", async () => {
    configurarApi({ email: "milton@florescer.com" });

    render(<PostCard post={post} isAdmin={false} />);

    await waitFor(() =>
      expect(
        screen.getByText("por: milton@florescer.com data: 01/07/2026"),
      ).toBeInTheDocument(),
    );
    expect(api.get).toHaveBeenCalledWith("/api/user-1/email");
  });

  it("não mostra botões de editar/apagar pra quem não é admin", async () => {
    configurarApi();

    render(<PostCard post={post} isAdmin={false} />);

    expect(
      screen.queryByRole("button", { name: "Editar post" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Apagar post" }),
    ).not.toBeInTheDocument();
  });

  it("mostra botões de editar/apagar pra admin e chama os callbacks", async () => {
    configurarApi();
    const onEditar = vi.fn();
    const onApagar = vi.fn();

    render(
      <PostCard
        post={post}
        isAdmin
        onEditar={onEditar}
        onApagar={onApagar}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Editar post" }));
    expect(onEditar).toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Apagar post" }));
    expect(onApagar).toHaveBeenCalled();
  });

  it("quebra o texto em um parágrafo justificado por linha, ignorando linhas em branco", async () => {
    configurarApi();

    render(
      <PostCard
        post={{
          ...post,
          texto: "Primeiro parágrafo.\n\nSegundo parágrafo.\nTerceiro parágrafo.",
        }}
        isAdmin={false}
      />,
    );

    const primeiro = screen.getByText("Primeiro parágrafo.");
    const segundo = screen.getByText("Segundo parágrafo.");
    const terceiro = screen.getByText("Terceiro parágrafo.");

    expect(primeiro.tagName).toBe("P");
    expect(segundo.tagName).toBe("P");
    expect(terceiro.tagName).toBe("P");
    expect(primeiro).toHaveClass("text-justify", "indent-[4ch]");
  });

  it("abre o lightbox ao clicar numa imagem", async () => {
    configurarApi({ imagens: [{ id: 1, img_url: "https://x/1.jpg" }] });

    render(<PostCard post={post} isAdmin={false} />);
    await waitFor(() =>
      expect(screen.getByAltText("Imagem do post")).toBeInTheDocument(),
    );

    await userEvent.click(screen.getByAltText("Imagem do post"));

    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();
  });
});
