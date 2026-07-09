import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function CadastroArvore() {
  const [especie, setEspecie] = useState("");
  const [nomeCrianca, setNomeCrianca] = useState("");
  const [escola, setEscola] = useState("");
  const [comunidade, setComunidade] = useState("");
  const [foto, setFoto] = useState(null);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);

  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    if (!foto) {
      setErro("Selecione a foto do dia do plantio.");
      return;
    }

    setEnviando(true);
    setErro(null);

    const formData = new FormData();
    formData.append("especie", especie);
    formData.append("nome_crianca", nomeCrianca);
    formData.append("escola", escola);
    if (comunidade) formData.append("comunidade", comunidade);
    formData.append("foto", foto);

    try {
      const res = await api.post("/api/arvores", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const novaArvoreId = res.data.dados?.id;
      navigate(novaArvoreId ? `/arvore/${novaArvoreId}` : "/perfil");
    } catch (err) {
      setErro(
        err.response?.data?.detail ?? "Não foi possível cadastrar a árvore.",
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="mb-1 text-2xl font-bold text-forest-900">
        Cadastrar árvore
      </h1>
      <p className="mb-8 text-forest-600">
        Registre uma nova árvore plantada e sua criança guardiã.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Espécie
          <input
            required
            value={especie}
            onChange={(e) => setEspecie(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Nome da criança guardiã
          <input
            required
            value={nomeCrianca}
            onChange={(e) => setNomeCrianca(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Escola
          <input
            required
            value={escola}
            onChange={(e) => setEscola(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Comunidade (opcional)
          <input
            value={comunidade}
            onChange={(e) => setComunidade(e.target.value)}
            className="rounded-lg border border-forest-200 px-3 py-2 outline-none focus:border-forest-500 focus:ring-2 focus:ring-forest-200"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-forest-800">
          Foto do dia do plantio
          <input
            type="file"
            accept="image/*"
            required
            onChange={(e) => setFoto(e.target.files?.[0] ?? null)}
            className="text-sm"
          />
        </label>

        {erro && <p className="text-sm text-red-600">{erro}</p>}

        <button
          type="submit"
          disabled={enviando}
          className="mt-2 rounded-lg bg-forest-700 px-4 py-2 font-semibold text-white transition hover:bg-forest-600 disabled:opacity-60"
        >
          {enviando ? "Cadastrando..." : "Cadastrar árvore"}
        </button>
      </form>
    </div>
  );
}
