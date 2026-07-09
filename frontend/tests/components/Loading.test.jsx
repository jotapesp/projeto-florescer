import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Loading from "../../src/components/Loading";

describe("Loading", () => {
  it("mostra o texto padrão", () => {
    render(<Loading />);
    expect(screen.getByText("Carregando...")).toBeInTheDocument();
  });

  it("mostra um texto customizado", () => {
    render(<Loading texto="Carregando árvores..." />);
    expect(screen.getByText("Carregando árvores...")).toBeInTheDocument();
  });
});
