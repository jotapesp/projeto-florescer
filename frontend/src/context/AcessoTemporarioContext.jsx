import { createContext, useContext, useMemo, useState } from "react";

const AcessoTemporarioContext = createContext(null);
const STORAGE_KEY = "florescer_acesso_temporario";

function lerAcessoSalvo() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function AcessoTemporarioProvider({ children }) {
  const [responsavel, setResponsavel] = useState(lerAcessoSalvo);

  function login(dadosResponsavel) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dadosResponsavel));
    setResponsavel(dadosResponsavel);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    setResponsavel(null);
  }

  const value = useMemo(
    () => ({
      responsavel,
      isAutenticado: !!responsavel,
      login,
      logout,
    }),
    [responsavel],
  );

  return (
    <AcessoTemporarioContext.Provider value={value}>
      {children}
    </AcessoTemporarioContext.Provider>
  );
}

export function useAcessoTemporario() {
  const context = useContext(AcessoTemporarioContext);
  if (!context) {
    throw new Error(
      "useAcessoTemporario precisa ser usado dentro de um AcessoTemporarioProvider",
    );
  }
  return context;
}
