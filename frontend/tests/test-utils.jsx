import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../src/context/AuthContext";

const STORAGE_KEY = "florescer_usuario";

export function renderComProvedores(ui, { rota = "/" } = {}) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <AuthProvider>{ui}</AuthProvider>
    </MemoryRouter>,
  );
}

export function usuarioLogado(overrides = {}) {
  return {
    id: "user-1",
    email: "teste@florescer.com",
    role: "user",
    ...overrides,
  };
}

export function salvarUsuarioLogado(usuario) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(usuario));
}
