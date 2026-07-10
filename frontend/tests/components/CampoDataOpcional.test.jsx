import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CampoDataOpcional from "../../src/components/CampoDataOpcional";

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

describe("CampoDataOpcional", () => {
  it("vem marcada por padrão quando não há valor, e não mostra o campo de data", () => {
    render(
      <CampoDataOpcional
        label="Data de plantio"
        labelCheckbox="Não informar a data de plantio agora"
        value=""
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getByLabelText("Não informar a data de plantio agora"),
    ).toBeChecked();
    expect(screen.queryByLabelText("Data de plantio")).not.toBeInTheDocument();
  });

  it("ao desmarcar, chama onChange com a data de hoje e revela o campo", async () => {
    const onChange = vi.fn();
    render(
      <CampoDataOpcional
        label="Data de plantio"
        labelCheckbox="Não informar a data de plantio agora"
        value=""
        onChange={onChange}
      />,
    );

    await userEvent.click(
      screen.getByLabelText("Não informar a data de plantio agora"),
    );

    expect(onChange).toHaveBeenCalledWith(hoje());
  });

  it("vem desmarcada quando o valor já vem preenchido, mostra o campo e permite editar", async () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <CampoDataOpcional
        label="Data de plantio"
        labelCheckbox="Não informar a data de plantio agora"
        value="2026-09-15"
        onChange={onChange}
      />,
    );

    expect(
      screen.getByLabelText("Não informar a data de plantio agora"),
    ).not.toBeChecked();
    expect(screen.getByLabelText("Data de plantio")).toHaveValue("2026-09-15");

    // userEvent.type não simula bem os segmentos de um input[type=date] no
    // jsdom; fireEvent.change é a forma confiável de mudar o valor aqui.
    fireEvent.change(screen.getByLabelText("Data de plantio"), {
      target: { value: "2026-10-01" },
    });
    expect(onChange).toHaveBeenLastCalledWith("2026-10-01");

    rerender(
      <CampoDataOpcional
        label="Data de plantio"
        labelCheckbox="Não informar a data de plantio agora"
        value=""
        onChange={onChange}
      />,
    );
    expect(screen.queryByLabelText("Data de plantio")).not.toBeInTheDocument();
  });

  it("ao marcar de novo, chama onChange com vazio e esconde o campo", async () => {
    const onChange = vi.fn();
    render(
      <CampoDataOpcional
        label="Data de plantio"
        labelCheckbox="Não informar a data de plantio agora"
        value="2026-09-15"
        onChange={onChange}
      />,
    );

    await userEvent.click(
      screen.getByLabelText("Não informar a data de plantio agora"),
    );

    expect(onChange).toHaveBeenCalledWith("");
  });
});
