import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { usuario, isAutenticado } = useAuth();

  const iniciais = usuario?.email?.slice(0, 2).toUpperCase() ?? "";

  return (
    <header className="sticky top-0 z-10 border-b border-forest-700 bg-forest-800">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-forest-50">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-7 w-7 text-forest-300"
          >
            <path d="M12 21c-4.5-.7-7.5-4.3-6.8-9.5C9 11.2 12 13 13.5 16 14.2 11.7 17.5 8.7 22 8c.7 6-3 10.6-9 11.4V21z" />
          </svg>
          <span className="font-semibold tracking-tight">
            Florescer do Amanhã
          </span>
        </Link>

        <div className="flex items-center gap-4">
          {isAutenticado && (
            <Link
              to="/cadastrar-arvore"
              className="hidden text-sm font-medium text-forest-100 hover:text-white sm:block"
            >
              Cadastrar árvore
            </Link>
          )}

          <Link
            to={isAutenticado ? "/perfil" : "/login"}
            title={isAutenticado ? "Meu perfil" : "Entrar"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-600 text-sm font-semibold text-white transition hover:bg-forest-500"
          >
            {isAutenticado ? (
              iniciais
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-5 w-5"
              >
                <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.2-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.8-3.6-5-8-5Z" />
              </svg>
            )}
          </Link>
        </div>
      </nav>
    </header>
  );
}
