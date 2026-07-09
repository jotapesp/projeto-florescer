import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/logo.svg";

export default function Navbar() {
  const { usuario, isAutenticado } = useAuth();

  const iniciais = usuario?.email?.slice(0, 2).toUpperCase() ?? "";

  return (
    <header className="sticky top-0 z-10 bg-forest-50 px-4 pb-3 pt-4">
      <nav className="mx-auto flex h-24 max-w-5xl items-center justify-between rounded-2xl bg-forest-700 px-6 shadow-lg">
        <div className="flex items-center gap-5">
          <Link to="/">
            <img src={logo} alt="Florescer do Amanhã" className="h-20 w-auto" />
          </Link>

          <div className="flex flex-col gap-1">
            <Link
              to="/"
              className="font-serif font-semibold tracking-tight text-forest-50 hover:text-white"
            >
              Florescer do Amanhã
            </Link>

            <div className="flex gap-4 text-sm font-light text-forest-200">
              <Link to="/arvores" className="hover:text-white">
                Árvores
              </Link>
              <Link to="/sobre-projeto" className="hover:text-white">
                Sobre o projeto
              </Link>
              {isAutenticado && (
                <Link to="/cadastrar-arvore" className="hover:text-white">
                  Cadastrar árvore
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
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
