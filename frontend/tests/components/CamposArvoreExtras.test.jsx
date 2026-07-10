import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CamposArvoreExtras from "../../src/components/CamposArvoreExtras";

const valoresVazios = {
  nome_cientifico: "",
  turma: "",
  local_destino: "",
  data_semeadura: "",
  data_plantio: "",
};

describe("CamposArvoreExtras", () => {
  it("renderiza os 5 campos", () => {
    render(<CamposArvoreExtras valores={valoresVazios} onChange={vi.fn()} />);

    expect(screen.getByLabelText("Nome científico (opcional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Turma (opcional)")).toBeInTheDocument();
    expect(screen.getByLabelText("Local de destino (opcional)")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Não informar a data de semeadura agora"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("Não informar a data de plantio agora"),
    ).toBeInTheDocument();
  });

  it("propaga mudanças de nome_cientifico via onChange", async () => {
    const onChange = vi.fn();
    render(<CamposArvoreExtras valores={valoresVazios} onChange={onChange} />);

    await userEvent.type(
      screen.getByLabelText("Nome científico (opcional)"),
      "T",
    );

    expect(onChange).toHaveBeenCalledWith("nome_cientifico", "T");
  });

  it("propaga mudanças de turma via onChange", async () => {
    const onChange = vi.fn();
    render(<CamposArvoreExtras valores={valoresVazios} onChange={onChange} />);

    await userEvent.type(screen.getByLabelText("Turma (opcional)"), "A");

    expect(onChange).toHaveBeenCalledWith("turma", "A");
  });

  it("propaga a seleção de local_destino via onChange", async () => {
    const onChange = vi.fn();
    render(<CamposArvoreExtras valores={valoresVazios} onChange={onChange} />);

    await userEvent.selectOptions(
      screen.getByLabelText("Local de destino (opcional)"),
      "Praça pública",
    );

    expect(onChange).toHaveBeenCalledWith("local_destino", "Praça pública");
  });

  it("propaga data_semeadura via onChange ao desmarcar a caixa", async () => {
    const onChange = vi.fn();
    render(<CamposArvoreExtras valores={valoresVazios} onChange={onChange} />);

    await userEvent.click(
      screen.getByLabelText("Não informar a data de semeadura agora"),
    );

    expect(onChange).toHaveBeenCalledWith(
      "data_semeadura",
      expect.any(String),
    );
  });

  it("propaga data_plantio via onChange ao desmarcar a caixa", async () => {
    const onChange = vi.fn();
    render(<CamposArvoreExtras valores={valoresVazios} onChange={onChange} />);

    await userEvent.click(
      screen.getByLabelText("Não informar a data de plantio agora"),
    );

    expect(onChange).toHaveBeenCalledWith("data_plantio", expect.any(String));
  });
});
