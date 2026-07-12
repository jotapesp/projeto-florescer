import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import NomeComCodigo from "../../src/components/NomeComCodigo";

describe("NomeComCodigo", () => {
  it("mostra só o nome quando não há código de identificação", () => {
    render(<NomeComCodigo nome="Ana" codIdentificacao={null} />);

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.queryByText(/-/)).not.toBeInTheDocument();
  });

  it("mostra o código junto do nome quando presente", () => {
    render(<NomeComCodigo nome="Ana" codIdentificacao="COD-5" />);

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText(/COD-5/)).toBeInTheDocument();
  });
});
