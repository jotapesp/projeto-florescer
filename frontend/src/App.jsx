import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import ProtectedRouteTemporario from "./components/ProtectedRouteTemporario";
import Home from "./pages/Home";
import TodasArvores from "./pages/TodasArvores";
import DetalheArvore from "./pages/DetalheArvore";
import Login from "./pages/Login";
import Perfil from "./pages/Perfil";
import CadastroArvore from "./pages/CadastroArvore";
import EditarArvore from "./pages/EditarArvore";
import SobreProjeto from "./pages/SobreProjeto";
import AcessoTemporario from "./pages/AcessoTemporario";
import ArvoresResponsavel from "./pages/ArvoresResponsavel";

function App() {
  return (
    <div className="flex min-h-dvh flex-col bg-forest-50">
      <Navbar />
      <main className="flex-1 pb-16 sm:pb-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/arvores" element={<TodasArvores />} />
          <Route path="/arvore/:id" element={<DetalheArvore />} />
          <Route path="/sobre-projeto" element={<SobreProjeto />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/perfil"
            element={
              <ProtectedRoute>
                <Perfil />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cadastrar-arvore"
            element={
              <ProtectedRoute>
                <CadastroArvore />
              </ProtectedRoute>
            }
          />
          <Route
            path="/arvore/:id/editar"
            element={
              <ProtectedRoute>
                <EditarArvore />
              </ProtectedRoute>
            }
          />
          <Route path="/acesso-temporario" element={<AcessoTemporario />} />
          <Route
            path="/acesso-temporario/arvores"
            element={
              <ProtectedRouteTemporario>
                <ArvoresResponsavel />
              </ProtectedRouteTemporario>
            }
          />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
