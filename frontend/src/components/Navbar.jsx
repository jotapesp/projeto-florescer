import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.svg";

export default function Navbar() {
  const { usuario, isAutenticado } = useAuth();

  const iniciais = usuario?.email?.slice(0, 2).toUpperCase() ?? "";

  return (
    <header className="sticky top-0 z-10 border-b border-forest-700 bg-forest-800">
      <nav className="mx-auto flex h-24 max-w-5xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-5 text-forest-50">
          <img src={logo} alt="" className="h-20 w-auto" />
          <span className="font-serif font-semibold tracking-tight">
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
