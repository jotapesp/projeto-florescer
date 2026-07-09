import { describe, expect, it } from "vitest";
import api from "../../src/services/api";

function rodarInterceptorDeRequisicao(config) {
  return api.interceptors.request.handlers[0].fulfilled(config);
}

describe("services/api", () => {
  it("não injeta x-usuario-id quando ninguém está logado", async () => {
    const config = await rodarInterceptorDeRequisicao({ headers: {} });

    expect(config.headers["x-usuario-id"]).toBeUndefined();
  });

  it("injeta x-usuario-id quando há usuário salvo no localStorage", async () => {
    localStorage.setItem(
      "florescer_usuario",
      JSON.stringify({ id: "user-42", email: "a@b.com", role: "user" }),
    );

    const config = await rodarInterceptorDeRequisicao({ headers: {} });

    expect(config.headers["x-usuario-id"]).toBe("user-42");
  });

  it("usa a VITE_API_URL configurada como baseURL", () => {
    expect(api.defaults.baseURL).toBe(import.meta.env.VITE_API_URL);
  });
});
