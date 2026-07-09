import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import SobreProjeto from "../../src/pages/SobreProjeto";

describe("SobreProjeto", () => {
  it("mostra o título institucional", () => {
    render(<SobreProjeto />);

    expect(
      screen.getByRole("heading", { name: "Projeto Florescer do Amanhã" }),
    ).toBeInTheDocument();
  });

  it("mostra o texto institucional", () => {
    render(<SobreProjeto />);

    expect(
      screen.getByText(/Semeando cuidado, meio ambiente e cidadania/),
    ).toBeInTheDocument();
  });

  it("mostra a citação final", () => {
    render(<SobreProjeto />);

    expect(
      screen.getByText(/fortalece o futuro das próximas gerações/),
    ).toBeInTheDocument();
  });
});
