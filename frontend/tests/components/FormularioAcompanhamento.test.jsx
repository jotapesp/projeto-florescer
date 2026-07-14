import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormularioAcompanhamento from "../../src/components/FormularioAcompanhamento";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

describe("FormularioAcompanhamento", () => {
  it("bloqueia o envio quando foto, comentário e altura estão todos vazios", async () => {
    render(<FormularioAcompanhamento arvoreId={1} />);

    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(
      await screen.findByText(
        "Informe pelo menos uma foto, um comentário ou uma altura.",
      ),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("envia apenas com altura preenchida, sem foto", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 1 } } });
    const onSucesso = vi.fn();

    render(<FormularioAcompanhamento arvoreId={1} onSucesso={onSucesso} />);

    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    await userEvent.type(screen.getByLabelText("Altura em cm (opcional)"), "42");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(onSucesso).toHaveBeenCalled());

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/arvore/1/historico");
    expect(formData.get("foto")).toBeNull();
    expect(formData.get("altura")).toBe("42");
    expect(formData.get("etapa")).toBe("estufa");
  });

  it("só envia data_evento quando a caixa de data é desmarcada", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 1 } } });

    render(<FormularioAcompanhamento arvoreId={1} />);

    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    await userEvent.type(
      screen.getByPlaceholderText(/já está com 40cm/),
      "Cresceu bastante",
    );
    await userEvent.click(
      screen.getByLabelText("Não informar a data deste ocorrido agora"),
    );
    // userEvent.type não simula bem os segmentos de um input[type=date] no
    // jsdom; fireEvent.change é a forma confiável de mudar o valor aqui.
    fireEvent.change(screen.getByLabelText("Data do ocorrido"), {
      target: { value: "2026-06-01" },
    });

    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("data_evento")).toBe("2026-06-01");
  });

  it("chama onCancelar ao clicar em Cancelar", async () => {
    const onCancelar = vi.fn();
    render(<FormularioAcompanhamento arvoreId={1} onCancelar={onCancelar} />);

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onCancelar).toHaveBeenCalled();
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Erro ao enviar" } },
    });

    render(<FormularioAcompanhamento arvoreId={1} />);

    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    await userEvent.type(screen.getByLabelText("Altura em cm (opcional)"), "10");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    expect(await screen.findByText("Erro ao enviar")).toBeInTheDocument();
  });

  it("pré-marca o status vivo com statusVivaAtual e envia status_viva sempre", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 1 } } });

    render(
      <FormularioAcompanhamento arvoreId={1} statusVivaAtual={false} />,
    );

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).not.toBeChecked();

    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    await userEvent.type(screen.getByLabelText("Altura em cm (opcional)"), "10");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("status_viva")).toBe("false");
  });

  it("assume vivo (true) quando statusVivaAtual não é informado", async () => {
    render(<FormularioAcompanhamento arvoreId={1} />);

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).toBeChecked();
  });

  it("permite desmarcar o status vivo antes de enviar", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 1 } } });

    render(
      <FormularioAcompanhamento arvoreId={1} statusVivaAtual={true} />,
    );

    await userEvent.click(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    );
    await userEvent.selectOptions(screen.getByLabelText("Etapa"), "estufa");
    await userEvent.type(screen.getByLabelText("Altura em cm (opcional)"), "10");
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("status_viva")).toBe("false");
  });
});

describe("FormularioAcompanhamento - modo editar", () => {
  const marcoExistente = {
    id: 7,
    etapa: "estufa",
    comentario: "Já com 40cm",
    altura: 40,
    foto: "https://exemplo.com/foto-atual.jpg",
    data_evento: "2026-06-01",
  };

  it("pré-preenche os campos com os dados do marco", () => {
    render(
      <FormularioAcompanhamento
        modo="editar"
        historicoId={7}
        marcoInicial={marcoExistente}
      />,
    );

    expect(screen.getByLabelText("Etapa")).toHaveValue("estufa");
    expect(screen.getByPlaceholderText(/já está com 40cm/)).toHaveValue(
      "Já com 40cm",
    );
    expect(screen.getByLabelText("Altura em cm (opcional)")).toHaveValue(40);
    expect(screen.getByLabelText("Data do ocorrido")).toHaveValue("2026-06-01");
    expect(
      screen.getByAltText("Foto atual deste acompanhamento"),
    ).toHaveAttribute("src", "https://exemplo.com/foto-atual.jpg");
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeInTheDocument();
  });

  it("envia as alterações pra rota de editar histórico, reenviando os campos não alterados", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 7 } } });
    const onSucesso = vi.fn();

    render(
      <FormularioAcompanhamento
        modo="editar"
        historicoId={7}
        marcoInicial={marcoExistente}
        statusVivaAtual={true}
        onSucesso={onSucesso}
      />,
    );

    await userEvent.clear(screen.getByPlaceholderText(/já está com 40cm/));
    await userEvent.type(
      screen.getByPlaceholderText(/já está com 40cm/),
      "Cresceu ainda mais",
    );
    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(onSucesso).toHaveBeenCalled());

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/historico/7/editar");
    expect(formData.get("etapa")).toBe("estufa");
    expect(formData.get("comentario")).toBe("Cresceu ainda mais");
    expect(formData.get("altura")).toBe("40");
    expect(formData.get("data_evento")).toBe("2026-06-01");
    expect(formData.get("status_viva")).toBe("true");
    // sem trocar a foto: o campo não deve ir no FormData.
    expect(formData.get("foto")).toBeNull();
  });

  it("permite trocar a foto do marco", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 7 } } });

    render(
      <FormularioAcompanhamento
        modo="editar"
        historicoId={7}
        marcoInicial={marcoExistente}
      />,
    );

    const arquivo = new File(["foto"], "nova.jpg", { type: "image/jpeg" });
    const inputArquivo = document.querySelector('input[type="file"]');
    await userEvent.upload(inputArquivo, arquivo);
    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("foto")).not.toBeNull();
  });

  it("não considera vazio quando o marco já tem foto, mesmo sem comentário/altura", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 7 } } });

    render(
      <FormularioAcompanhamento
        modo="editar"
        historicoId={7}
        marcoInicial={{ id: 7, etapa: "estufa", foto: "https://exemplo.com/foto.jpg" }}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    await waitFor(() => expect(api.post).toHaveBeenCalled());
  });

  it("mostra mensagem de erro específica de edição quando a API falha", async () => {
    api.post.mockRejectedValueOnce({ response: { data: {} } });

    render(
      <FormularioAcompanhamento
        modo="editar"
        historicoId={7}
        marcoInicial={marcoExistente}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));

    expect(
      await screen.findByText("Não foi possível salvar as alterações."),
    ).toBeInTheDocument();
  });
});
