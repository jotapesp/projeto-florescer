import { describe, expect, it } from "vitest";
import { parseDataSegura } from "../../src/utils/parseDataSegura";

describe("parseDataSegura", () => {
  it("interpreta uma data pura (YYYY-MM-DD) no fuso local, sem cair um dia", () => {
    // Regressão: new Date("2026-07-15") é interpretado como meia-noite UTC;
    // em fusos atrás de UTC (ex: Brasil) isso vira o dia 14 na exibição local.
    const resultado = parseDataSegura("2026-07-15");
    expect(resultado.getFullYear()).toBe(2026);
    expect(resultado.getMonth()).toBe(6); // julho = índice 6
    expect(resultado.getDate()).toBe(15);
  });

  it("deixa um timestamp completo intacto (já tem hora/fuso)", () => {
    const resultado = parseDataSegura("2026-07-15T12:00:00Z");
    expect(resultado.getTime()).toBe(
      new Date("2026-07-15T12:00:00Z").getTime(),
    );
  });

  it("retorna null para valor vazio", () => {
    expect(parseDataSegura(null)).toBeNull();
    expect(parseDataSegura(undefined)).toBeNull();
    expect(parseDataSegura("")).toBeNull();
  });
});
