import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children }) {
  const { isAutenticado } = useAuth();
  const location = useLocation();

  if (!isAutenticado) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
