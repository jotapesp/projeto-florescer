import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
});

const STORAGE_KEY = "florescer_usuario";

api.interceptors.request.use((config) => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const usuario = JSON.parse(raw);
    if (usuario?.id) {
      config.headers["x-usuario-id"] = usuario.id;
    }
  }
  return config;
});

export default api;
