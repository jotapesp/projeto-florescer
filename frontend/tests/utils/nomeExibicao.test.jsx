import { describe, expect, it } from "vitest";
import { nomeExibicao } from "../../src/utils/nomeExibicao";

describe("nomeExibicao", () => {
  it("retorna nome + sobrenome quando os dois existem", () => {
    expect(
      nomeExibicao({ nome: "Ely", sobrenome: "Jr", email: "ely@x.com" }),
    ).toBe("Ely Jr");
  });

  it("retorna só o nome quando não há sobrenome", () => {
    expect(nomeExibicao({ nome: "Ely", sobrenome: null, email: "ely@x.com" })).toBe(
      "Ely",
    );
  });

  it("retorna o e-mail quando não há nome nem sobrenome", () => {
    expect(
      nomeExibicao({ nome: null, sobrenome: null, email: "ely@x.com" }),
    ).toBe("ely@x.com");
  });

  it("retorna o e-mail quando só há sobrenome sem nome", () => {
    expect(
      nomeExibicao({ nome: null, sobrenome: "Jr", email: "ely@x.com" }),
    ).toBe("ely@x.com");
  });
});
