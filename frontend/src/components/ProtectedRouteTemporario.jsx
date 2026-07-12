import { Navigate, useLocation } from "react-router-dom";
import { useAcessoTemporario } from "../context/AcessoTemporarioContext";

export default function ProtectedRouteTemporario({ children }) {
  const { isAutenticado } = useAcessoTemporario();
  const location = useLocation();

  if (!isAutenticado) {
    return <Navigate to="/acesso-temporario" state={{ from: location }} replace />;
  }

  return children;
}
