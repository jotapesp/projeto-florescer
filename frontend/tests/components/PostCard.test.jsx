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
  texto: "Mutirão de plantio na escola",
  created_at: "2026-07-01T12:00:00",
};

describe("PostCard", () => {
  it("mostra o texto do post e busca as imagens dele", async () => {
    api.get.mockResolvedValueOnce({
      data: { imagens: [{ id: 1, img_url: "https://x/1.jpg" }] },
    });

    render(<PostCard post={post} isAdmin={false} />);

    expect(screen.getByText("Mutirão de plantio na escola")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/posts/5/imagens");
    await waitFor(() =>
      expect(screen.getByAltText("Imagem do post")).toBeInTheDocument(),
    );
  });

  it("não mostra nenhuma imagem quando o post não tem", async () => {
    api.get.mockResolvedValueOnce({ data: { imagens: [] } });

    render(<PostCard post={post} isAdmin={false} />);

    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(screen.queryByAltText("Imagem do post")).not.toBeInTheDocument();
  });

  it("não mostra botões de editar/apagar pra quem não é admin", async () => {
    api.get.mockResolvedValueOnce({ data: { imagens: [] } });

    render(<PostCard post={post} isAdmin={false} />);

    expect(
      screen.queryByRole("button", { name: "Editar post" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Apagar post" }),
    ).not.toBeInTheDocument();
  });

  it("mostra botões de editar/apagar pra admin e chama os callbacks", async () => {
    api.get.mockResolvedValueOnce({ data: { imagens: [] } });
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

  it("abre o lightbox ao clicar numa imagem", async () => {
    api.get.mockResolvedValueOnce({
      data: { imagens: [{ id: 1, img_url: "https://x/1.jpg" }] },
    });

    render(<PostCard post={post} isAdmin={false} />);
    await waitFor(() =>
      expect(screen.getByAltText("Imagem do post")).toBeInTheDocument(),
    );

    await userEvent.click(screen.getByAltText("Imagem do post"));

    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();
  });
});
