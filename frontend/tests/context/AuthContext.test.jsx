import { describe, expect, it } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { AuthProvider, useAuth } from "../../src/context/AuthContext";

function wrapper({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}

describe("AuthContext", () => {
  it("começa deslogado quando não há nada salvo", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAutenticado).toBe(false);
    expect(result.current.usuario).toBeNull();
    expect(result.current.isAdmin).toBe(false);
  });

  it("login salva o usuário no estado e no localStorage", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login({ id: "1", email: "a@b.com", role: "admin" });
    });

    expect(result.current.isAutenticado).toBe(true);
    expect(result.current.isAdmin).toBe(true);
    expect(JSON.parse(localStorage.getItem("florescer_usuario"))).toEqual({
      id: "1",
      email: "a@b.com",
      role: "admin",
    });
  });

  it("logout limpa o estado e o localStorage", () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.login({ id: "1", email: "a@b.com", role: "user" });
    });
    act(() => {
      result.current.logout();
    });

    expect(result.current.isAutenticado).toBe(false);
    expect(result.current.usuario).toBeNull();
    expect(localStorage.getItem("florescer_usuario")).toBeNull();
  });

  it("recupera o usuário já salvo no localStorage ao montar", () => {
    localStorage.setItem(
      "florescer_usuario",
      JSON.stringify({ id: "2", email: "b@c.com", role: "user" }),
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.usuario.email).toBe("b@c.com");
    expect(result.current.isAdmin).toBe(false);
  });

  it("useAuth fora do AuthProvider lança erro", () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      "useAuth precisa ser usado dentro de um AuthProvider",
    );
  });
});
