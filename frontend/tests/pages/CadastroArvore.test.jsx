import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../src/context/AuthContext";
import CadastroArvore from "../../src/pages/CadastroArvore";
import api from "../../src/services/api";

vi.mock("../../src/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

vi.mock("react-leaflet", () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  Marker: ({ children, eventHandlers }) => (
    <div data-testid="marker">
      <button
        onClick={() =>
          eventHandlers.dragend({
            target: { getLatLng: () => ({ lat: -19, lng: -54 }) },
          })
        }
      >
        simular-drag
      </button>
      {children}
    </div>
  ),
  useMap: () => ({ invalidateSize: vi.fn() }),
}));

// Por padrão a geolocalização "funciona" em todos os testes, pra não afetar
// os que não têm relação com localização — os testes específicos de
// geolocalização sobrescrevem esse mock com falha/sucesso conforme o caso.
beforeEach(() => {
  navigator.geolocation = {
    getCurrentPosition: vi.fn((sucesso) => {
      sucesso({ coords: { latitude: -18.5, longitude: -53.6 } });
    }),
  };
});

function renderCadastro() {
  return render(
    <MemoryRouter initialEntries={["/cadastrar-arvore"]}>
      <AuthProvider>
        <Routes>
          <Route path="/cadastrar-arvore" element={<CadastroArvore />} />
          <Route path="/arvore/:id" element={<div>Página da árvore nova</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function preencherCamposBasicos() {
  await userEvent.type(screen.getByLabelText("Espécie"), "Ypê Amarelo");
  await userEvent.type(screen.getByLabelText("Nome da criança guardiã"), "Ely Jr.");
  await userEvent.type(screen.getByLabelText("Escola"), "EE Milton Pinheiro");
}

async function preencherFormulario() {
  await preencherCamposBasicos();
  const arquivo = new File(["foto"], "plantio.jpg", { type: "image/jpeg" });
  const inputArquivo = document.querySelector('input[type="file"]');
  await userEvent.upload(inputArquivo, arquivo);
}

/**
 * jsdom não implementa corretamente a constraint validation de
 * `input[type=file][required]` (o `.files` é preenchido, mas
 * `validity.valid` continua `false`), então clicar no botão de submit real
 * fica bloqueado pela validação nativa do form antes do React ver o evento.
 * Disparar "submit" direto no form contorna essa limitação do ambiente de
 * teste (o app em um navegador real funciona normalmente).
 */
function submeterFormulario() {
  fireEvent.submit(document.querySelector("form"));
}

describe("CadastroArvore", () => {
  it("cadastra a árvore com foto e navega para a página dela", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/arvores");
    expect(formData.get("especie")).toBe("Ypê Amarelo");
    expect(formData.get("nome_crianca")).toBe("Ely Jr.");
    expect(formData.get("escola")).toBe("EE Milton Pinheiro");
  });

  it("não mostra nem envia o campo de status vivo no cadastro (só existe na edição)", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    expect(
      screen.queryByLabelText("Está tudo bem com esta árvore!"),
    ).not.toBeInTheDocument();

    await preencherFormulario();
    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("status_viva")).toBeNull();
  });

  it("cadastra a árvore sem foto, só com data de semeadura preenchida", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 43 } } });

    renderCadastro();
    await preencherCamposBasicos();
    await userEvent.click(
      screen.getByLabelText("Não informar a data de semeadura agora"),
    );
    // userEvent.type não simula bem os segmentos de um input[type=date] no
    // jsdom; fireEvent.change é a forma confiável de mudar o valor aqui.
    fireEvent.change(screen.getByLabelText("Data de semeadura"), {
      target: { value: "2026-05-01" },
    });

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("foto")).toBeNull();
    expect(formData.get("data_semeadura")).toBe("2026-05-01");
  });

  it("bloqueia o envio quando foto, semeadura e plantio estão todos vazios", async () => {
    renderCadastro();
    await preencherCamposBasicos();

    submeterFormulario();

    expect(
      await screen.findByText(
        "Informe pelo menos uma foto, uma data de semeadura ou uma data de plantio.",
      ),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("mostra mensagem de erro quando a API falha", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { detail: "Erro ao cadastrar" } },
    });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Erro ao cadastrar")).toBeInTheDocument(),
    );
  });

  it("define um monitor existente e envia id_monitor no cadastro", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/api/monitores")
        return Promise.resolve({
          data: { dados: [{ id: 3, nome: "Ana", cod_identificacao: null }] },
        });
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();

    await userEvent.click(screen.getByRole("button", { name: "Definir monitor" }));
    await userEvent.click(await screen.findByText("Ana"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(
      screen.getByRole("button", { name: "Monitor: Ana" }),
    ).toBeInTheDocument();

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );
    const [, formData] = api.post.mock.calls.find(([url]) => url === "/api/arvores");
    expect(formData.get("id_monitor")).toBe("3");
  });

  it("cria um novo responsável legal pelo popup e usa no cadastro", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/api/responsaveis")
        return Promise.resolve({ data: { dados: [] } });
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });
    api.post.mockImplementation((url) => {
      if (url === "/api/responsaveis")
        return Promise.resolve({ data: { dados: { id: 9 } } });
      if (url === "/api/arvores")
        return Promise.resolve({ data: { dados: { id: 42 } } });
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });

    renderCadastro();
    await preencherFormulario();

    await userEvent.click(
      screen.getByRole("button", { name: "Definir responsável legal" }),
    );
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/responsaveis"));
    await userEvent.click(screen.getByLabelText("Adicionar um novo"));
    await userEvent.type(screen.getByLabelText("Nome"), "Bia");
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Responsável legal: Bia" }),
      ).toBeInTheDocument(),
    );

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );
    const chamadaArvore = api.post.mock.calls.find(([url]) => url === "/api/arvores");
    expect(chamadaArvore[1].get("id_responsavel_legal")).toBe("9");
  });

  it("remove o monitor selecionado", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/api/monitores")
        return Promise.resolve({
          data: { dados: [{ id: 3, nome: "Ana", cod_identificacao: null }] },
        });
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });

    renderCadastro();

    await userEvent.click(screen.getByRole("button", { name: "Definir monitor" }));
    await userEvent.click(await screen.findByText("Ana"));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));
    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    expect(
      screen.getByRole("button", { name: "Definir monitor" }),
    ).toBeInTheDocument();
  });

  it("cancelar o popup de monitor não define nada", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/api/monitores")
        return Promise.resolve({ data: { dados: [] } });
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });

    renderCadastro();

    await userEvent.click(screen.getByRole("button", { name: "Definir monitor" }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/api/monitores"));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(
      screen.getByRole("button", { name: "Definir monitor" }),
    ).toBeInTheDocument();
  });
});

describe("CadastroArvore - modo editar", () => {
  const arvoreExistente = {
    id: 7,
    especie: "Ypê Roxo",
    nome_crianca: "Maria",
    escola: "EE Z",
    comunidade: "",
    nome_cientifico: "",
    turma: "",
    local_destino: "",
    data_semeadura: null,
    data_plantio: "2026-09-10",
    url_foto_inicial: "https://exemplo.com/foto-atual.jpg",
  };

  function renderEdicao(arvore = arvoreExistente) {
    return render(
      <MemoryRouter initialEntries={["/arvore/7/editar"]}>
        <AuthProvider>
          <Routes>
            <Route
              path="/arvore/7/editar"
              element={
                <CadastroArvore modo="editar" arvoreInicial={arvore} arvoreId={7} />
              }
            />
            <Route path="/arvore/:id" element={<div>Página da árvore</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>,
    );
  }

  it("pré-preenche os campos com os dados atuais da árvore", () => {
    renderEdicao();

    expect(screen.getByLabelText("Espécie")).toHaveValue("Ypê Roxo");
    expect(screen.getByLabelText("Nome da criança guardiã")).toHaveValue("Maria");
    expect(screen.getByLabelText("Escola")).toHaveValue("EE Z");
    expect(screen.getByLabelText("Data de plantio")).toHaveValue("2026-09-10");
    expect(
      screen.getByRole("heading", { name: "Editar árvore" }),
    ).toBeInTheDocument();
    expect(screen.getByAltText("Foto atual da árvore")).toHaveAttribute(
      "src",
      "https://exemplo.com/foto-atual.jpg",
    );
    expect(
      screen.getByRole("button", { name: "Salvar alterações" }),
    ).toBeInTheDocument();
  });

  it("envia as alterações para a rota de editar e navega para a árvore", async () => {
    api.post.mockResolvedValueOnce({ data: { mensagem: "ok" } });

    renderEdicao();
    await userEvent.clear(screen.getByLabelText("Nome da criança guardiã"));
    await userEvent.type(
      screen.getByLabelText("Nome da criança guardiã"),
      "Maria Clara",
    );

    fireEvent.submit(document.querySelector("form"));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore")).toBeInTheDocument(),
    );

    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/api/arvore/7/editar");
    expect(formData.get("nome_crianca")).toBe("Maria Clara");
  });

  it("nunca chama geolocalização e reenvia a localização já salva", async () => {
    api.post.mockResolvedValueOnce({ data: { mensagem: "ok" } });

    renderEdicao();
    fireEvent.submit(document.querySelector("form"));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore")).toBeInTheDocument(),
    );

    expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled();
  });

  it("permite informar localização manualmente e salva sem bloquear quando não usada", async () => {
    api.post.mockResolvedValueOnce({ data: { mensagem: "ok" } });

    renderEdicao();
    await userEvent.click(
      screen.getByRole("button", { name: "Informar localização manualmente" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    fireEvent.submit(document.querySelector("form"));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore")).toBeInTheDocument(),
    );

    // arvoreExistente não tem latitude/longitude: o painel manual deve ter
    // caído no fallback de Figueirão.
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("latitude")).toBe("-18.678720615902467");
    expect(formData.get("longitude")).toBe("-53.63795031306708");
  });

  it("salvar sem nunca abrir o painel manual funciona normalmente (localização continua opcional)", async () => {
    api.post.mockResolvedValueOnce({ data: { mensagem: "ok" } });

    renderEdicao();
    fireEvent.submit(document.querySelector("form"));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore")).toBeInTheDocument(),
    );

    expect(
      screen.queryByText("Localização não encontrada"),
    ).not.toBeInTheDocument();
  });

  it("pré-marca 'Está tudo bem com esta árvore!' com o status_viva atual e envia no FormData", async () => {
    api.post.mockResolvedValueOnce({ data: { mensagem: "ok" } });

    renderEdicao({ ...arvoreExistente, status_viva: false });

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).not.toBeChecked();

    fireEvent.submit(document.querySelector("form"));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore")).toBeInTheDocument(),
    );

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("status_viva")).toBe("false");
  });

  it("assume vivo (true) quando a árvore não tem status_viva definido ainda", () => {
    renderEdicao();

    expect(
      screen.getByLabelText("Está tudo bem com esta árvore!"),
    ).toBeChecked();
  });

  it("pré-preenche o nome do monitor já vinculado à árvore", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/api/monitores")
        return Promise.resolve({
          data: { dados: [{ id: 3, nome: "Ana", cod_identificacao: null }] },
        });
      return Promise.reject(new Error(`URL inesperada: ${url}`));
    });

    renderEdicao({ ...arvoreExistente, id_monitor: 3 });

    expect(
      await screen.findByRole("button", { name: "Monitor: Ana" }),
    ).toBeInTheDocument();
  });
});

describe("CadastroArvore - geolocalização", () => {
  it("envia a localização obtida automaticamente, sem mostrar modal", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("latitude")).toBe("-18.5");
    expect(formData.get("longitude")).toBe("-53.6");
    expect(
      screen.queryByText("Localização não encontrada"),
    ).not.toBeInTheDocument();
  });

  it("mostra o modal quando a geolocalização falha, e Confirmar envia sem localização", async () => {
    navigator.geolocation.getCurrentPosition = vi.fn((_sucesso, erro) =>
      erro(new Error("Permissão negada")),
    );
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    expect(
      await screen.findByText("Localização não encontrada"),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("latitude")).toBeNull();
    expect(formData.get("longitude")).toBeNull();
  });

  it("'Inserir localização' busca de novo sem enviar, e permite completar o cadastro depois", async () => {
    navigator.geolocation.getCurrentPosition = vi
      .fn()
      .mockImplementationOnce((_sucesso, erro) => erro(new Error("negada")))
      .mockImplementation((sucesso) =>
        sucesso({ coords: { latitude: -18.5, longitude: -53.6 } }),
      );
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();
    submeterFormulario();

    expect(
      await screen.findByText("Localização não encontrada"),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Inserir localização" }),
    );

    expect(
      screen.queryByText("Localização não encontrada"),
    ).not.toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );
    expect(
      screen.queryByText("Localização não encontrada"),
    ).not.toBeInTheDocument();

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("latitude")).toBe("-18.5");
  });

  it("permite sobrescrever a localização automática pelo painel manual", async () => {
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();

    await userEvent.click(
      screen.getByRole("button", { name: "Informar localização manualmente" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "simular-drag" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );

    // a geolocalização automática já tinha dado -18.5/-53.6; o arrasto no
    // painel manual (mock simula -19/-54) deve sobrescrever esse valor.
    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("latitude")).toBe("-19");
    expect(formData.get("longitude")).toBe("-54");
  });

  it("painel manual cai no fallback de Figueirão quando a geolocalização falhou, evitando o modal de bloqueio", async () => {
    navigator.geolocation.getCurrentPosition = vi.fn((_sucesso, erro) =>
      erro(new Error("Permissão negada")),
    );
    api.post.mockResolvedValueOnce({ data: { dados: { id: 42 } } });

    renderCadastro();
    await preencherFormulario();

    await userEvent.click(
      screen.getByRole("button", { name: "Informar localização manualmente" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    submeterFormulario();

    await waitFor(() =>
      expect(screen.getByText("Página da árvore nova")).toBeInTheDocument(),
    );
    expect(
      screen.queryByText("Localização não encontrada"),
    ).not.toBeInTheDocument();

    const [, formData] = api.post.mock.calls[0];
    expect(formData.get("latitude")).toBe("-18.678720615902467");
    expect(formData.get("longitude")).toBe("-53.63795031306708");
  });
});
