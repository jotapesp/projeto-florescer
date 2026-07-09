import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);
const STORAGE_KEY = "florescer_usuario";

function lerUsuarioSalvo() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(lerUsuarioSalvo);

  function login(dadosUsuario) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dadosUsuario));
    setUsuario(dadosUsuario);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setUsuario(null);
  }

  const value = useMemo(
    () => ({
      usuario,
      isAutenticado: !!usuario,
      isAdmin: usuario?.role === "admin",
      login,
      logout,
    }),
    [usuario],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth precisa ser usado dentro de um AuthProvider");
  }
  return context;
}
