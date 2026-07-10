import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormularioPost from "../../src/components/FormularioPost";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

describe("FormularioPost - modo editar", () => {
  it("prefila o título e o texto e não mostra a seção de imagens", () => {
    render(
      <FormularioPost
        modo="editar"
        postInicial={{ id: 7, titulo: "Título original", texto: "Texto original" }}
        onSucesso={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Título")).toHaveValue("Título original");
    expect(screen.getByLabelText("Texto")).toHaveValue("Texto original");
    expect(screen.queryByText("Imagens (até 2)")).not.toBeInTheDocument();
  });

  it("submete a edição chamando a rota de editar", async () => {
    const onSucesso = vi.fn();
    api.post.mockResolvedValueOnce({ data: { status: "Post 7 editado" } });

    render(
      <FormularioPost
        modo="editar"
        postInicial={{ id: 7, titulo: "Título original", texto: "Texto original" }}
        onSucesso={onSucesso}
      />,
    );

    await userEvent.clear(screen.getByLabelText("Título"));
    await userEvent.type(screen.getByLabelText("Título"), "Título editado");
    await userEvent.clear(screen.getByLabelText("Texto"));
    await userEvent.type(screen.getByLabelText("Texto"), "Texto editado");
    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(onSucesso).toHaveBeenCalledOnce());
    expect(api.post).toHaveBeenCalledWith("/api/posts/7/editar", {
      titulo: "Título editado",
      texto: "Texto editado",
    });
  });
});

describe("FormularioPost - modo criar", () => {
  it("submete sem imagens quando nenhuma foi escolhida", async () => {
    const onSucesso = vi.fn();
    api.post.mockResolvedValueOnce({ data: { mensagem: "Post publicado" } });

    render(<FormularioPost modo="criar" onSucesso={onSucesso} />);

    await userEvent.type(screen.getByLabelText("Título"), "Novidade");
    await userEvent.type(screen.getByLabelText("Texto"), "Novidade do projeto");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() => expect(onSucesso).toHaveBeenCalledOnce());
    expect(api.post).toHaveBeenCalledWith("/api/posts", {
      titulo: "Novidade",
      texto: "Novidade do projeto",
      imagens: [],
    });
  });

  it("envia uma foto nova e inclui a URL retornada no submit", async () => {
    api.post.mockImplementation((url) => {
      if (url === "/api/galeria") {
        return Promise.resolve({ data: { dados: { url_foto: "https://x/nova.jpg" } } });
      }
      return Promise.resolve({ data: { mensagem: "Post publicado" } });
    });

    render(<FormularioPost modo="criar" onSucesso={vi.fn()} />);

    const arquivo = new File(["foto"], "nova.jpg", { type: "image/jpeg" });
    const inputArquivo = document.querySelector('input[type="file"]');
    await userEvent.upload(inputArquivo, arquivo);

    await waitFor(() =>
      expect(screen.getByAltText("Imagem selecionada")).toBeInTheDocument(),
    );

    await userEvent.type(screen.getByLabelText("Título"), "Com foto");
    await userEvent.type(screen.getByLabelText("Texto"), "Com foto nova");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/api/posts", {
        titulo: "Com foto",
        texto: "Com foto nova",
        imagens: ["https://x/nova.jpg"],
      }),
    );
  });

  it("escolhe uma foto já existente da galeria", async () => {
    api.get.mockResolvedValueOnce({
      data: { fotos: [{ id: 9, url_foto: "https://x/existente.jpg" }] },
    });
    api.post.mockResolvedValueOnce({ data: { mensagem: "Post publicado" } });

    render(<FormularioPost modo="criar" onSucesso={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Escolher da galeria" }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/admin/galeria"));

    await userEvent.click(screen.getByAltText("Foto da galeria"));

    await waitFor(() =>
      expect(screen.getByAltText("Imagem selecionada")).toBeInTheDocument(),
    );

    await userEvent.type(screen.getByLabelText("Título"), "Com foto da galeria");
    await userEvent.type(screen.getByLabelText("Texto"), "Com foto da galeria");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));

    expect(api.post).toHaveBeenCalledWith("/api/posts", {
      titulo: "Com foto da galeria",
      texto: "Com foto da galeria",
      imagens: ["https://x/existente.jpg"],
    });
  });

  it("esconde os botões de adicionar imagem ao atingir o limite de 2", async () => {
    let contador = 0;
    api.post.mockImplementation((url) => {
      if (url === "/api/galeria") {
        contador += 1;
        return Promise.resolve({
          data: { dados: { url_foto: `https://x/foto-${contador}.jpg` } },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(<FormularioPost modo="criar" onSucesso={vi.fn()} />);

    const inputArquivo = document.querySelector('input[type="file"]');
    await userEvent.upload(
      inputArquivo,
      new File(["a"], "a.jpg", { type: "image/jpeg" }),
    );
    await waitFor(() =>
      expect(screen.getAllByAltText("Imagem selecionada")).toHaveLength(1),
    );

    await userEvent.upload(
      document.querySelector('input[type="file"]'),
      new File(["b"], "b.jpg", { type: "image/jpeg" }),
    );
    await waitFor(() =>
      expect(screen.getAllByAltText("Imagem selecionada")).toHaveLength(2),
    );

    expect(
      screen.queryByRole("button", { name: "Escolher da galeria" }),
    ).not.toBeInTheDocument();
    expect(document.querySelector('input[type="file"]')).not.toBeInTheDocument();
  });

  it("remove uma imagem já selecionada", async () => {
    api.post.mockResolvedValueOnce({
      data: { dados: { url_foto: "https://x/foto.jpg" } },
    });

    render(<FormularioPost modo="criar" onSucesso={vi.fn()} />);

    const inputArquivo = document.querySelector('input[type="file"]');
    await userEvent.upload(
      inputArquivo,
      new File(["a"], "a.jpg", { type: "image/jpeg" }),
    );
    await waitFor(() =>
      expect(screen.getByAltText("Imagem selecionada")).toBeInTheDocument(),
    );

    await userEvent.click(screen.getByRole("button", { name: "Remover imagem" }));

    expect(screen.queryByAltText("Imagem selecionada")).not.toBeInTheDocument();
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Erro ao publicar" } },
    });

    render(<FormularioPost modo="criar" onSucesso={vi.fn()} />);
    await userEvent.type(screen.getByLabelText("Título"), "Vai falhar");
    await userEvent.type(screen.getByLabelText("Texto"), "Vai falhar");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));

    await waitFor(() =>
      expect(screen.getByText("Erro ao publicar")).toBeInTheDocument(),
    );
  });

  it("chama onCancelar ao clicar em Cancelar", async () => {
    const onCancelar = vi.fn();
    render(<FormularioPost modo="criar" onSucesso={vi.fn()} onCancelar={onCancelar} />);

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancelar).toHaveBeenCalledOnce();
  });
});
