import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useAcessoTemporario } from "../context/AcessoTemporarioContext";
import logo from "../assets/logo.svg";

function IconeArvore() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M11,21v-4.3c-0.5,0.2-1,0.3-1.5,0.3C7,17,5,15,5,12.5c0-1.3,0.5-2.4,1.4-3.2C6.1,8.7,6,8.1,6,7.5C6,5,8,3,10.5,3 c1.6,0,2.9,0.8,3.8,2c0.1,0,0.2,0,0.2,0c3,0,5.5,2.5,5.5,5.5S17.5,16,14.5,16c-0.5,0-1-0.1-1.5-0.2V21H11z" />
    </svg>
  );
}

function IconeInfo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="h-5 w-5"
    >
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" d="M12 11v5" />
      <circle cx="12" cy="8" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconePessoa() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.4 0-8 2.2-8 5v1a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-1c0-2.8-3.6-5-8-5Z" />
    </svg>
  );
}

export default function Navbar() {
  const { usuario, isAutenticado } = useAuth();
  const { isAutenticado: isAutenticadoTemporario, logout: sairTemporario } =
    useAcessoTemporario();
  const navigate = useNavigate();

  const iniciais = usuario?.email?.slice(0, 2).toUpperCase() ?? "";

  function handleSairTemporario() {
    sairTemporario();
    navigate("/");
  }

  return (
    <header className="sticky top-0 z-20 bg-forest-50 px-4 pb-3 pt-4">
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

            <div className="flex items-center gap-3 text-sm font-light text-forest-200 sm:gap-4">
              <Link
                to="/arvores"
                title="Árvores"
                className="flex items-center gap-1 hover:text-white"
              >
                <span
                  title="Árvores"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-forest-200/40 sm:hidden"
                >
                  <IconeArvore />
                </span>
                <span className="hidden sm:inline">Árvores</span>
              </Link>
              <Link
                to="/sobre-projeto"
                title="Sobre o projeto"
                className="flex items-center gap-1 hover:text-white"
              >
                <span
                  title="Sobre o projeto"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-forest-200/40 sm:hidden"
                >
                  <IconeInfo />
                </span>
                <span className="hidden sm:inline">Sobre o projeto</span>
              </Link>
              {isAutenticado && (
                <Link
                  to="/cadastrar-arvore"
                  title="Cadastrar árvore"
                  className="flex items-center gap-1 hover:text-white"
                >
                  <span
                    title="Cadastrar árvore"
                    className="flex h-8 items-center gap-0.5 rounded-full border border-forest-200/40 px-2 sm:hidden"
                  >
                    <span className="text-base leading-none">+</span>
                    <IconeArvore />
                  </span>
                  <span className="hidden sm:inline">Cadastrar árvore</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {!isAutenticado && isAutenticadoTemporario ? (
            <div className="flex flex-col items-center gap-0.5">
              <Link
                to="/acesso-temporario/arvores"
                title="Suas árvores"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-600 text-sm font-semibold text-white transition hover:bg-forest-500"
              >
                <IconePessoa />
              </Link>
              <button
                type="button"
                onClick={handleSairTemporario}
                className="text-[10px] font-semibold text-forest-200 underline hover:text-white"
              >
                Sair
              </button>
            </div>
          ) : (
            <Link
              to={isAutenticado ? "/perfil" : "/login"}
              title={isAutenticado ? "Meu perfil" : "Entrar"}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-forest-600 text-sm font-semibold text-white transition hover:bg-forest-500"
            >
              {isAutenticado ? iniciais : <IconePessoa />}
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
