import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Loading from "../components/Loading";
import ListaArvores from "../components/ListaArvores";
import GaleriaFotos from "../components/GaleriaFotos";
import IconButton from "../components/IconButton";
import { useAcessoTemporario } from "../context/AcessoTemporarioContext";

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

function IconeMinhasFotos() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="currentColor"
      className="h-5 w-5"
    >
      <path d="M27.733 19.635l-1.316 4.914-0.037 0.010-1.438 5.367-9.296-2.49-0.111 0.029-9.788-2.622-0.017-0.064-2.605-0.699 0.493-1.841 0.032 0.009 4.829-18.022-0.032-0.009 0.509-1.897 17.105 4.584 0.016-0.056 4.711 1.262-3.072 11.46 0.017 0.065zM28.382 9.498l-18.023-4.829-3.558 13.28 18.021 4.828 3.56-13.279zM12.234 13.392l1.194 2.045 3.107-2.925 1.583 2.766 4.185-3.689 1.047 8.559-13.822-3.706 2.706-3.050zM13.127 11.38c-0.785-0.211-1.252-1.019-1.041-1.804s1.018-1.253 1.804-1.042c0.785 0.211 1.252 1.019 1.041 1.804s-1.018 1.253-1.804 1.042zM21.64 4.479l-0.414 0.111-3.795-1.017 5.598-1.5 0.866 3.231-2.19-0.587-0.065-0.238zM3.617 9.309l1.242 4.635-1.017 3.794-2.63-9.818 5.668-1.519-0.587 2.19-2.676 0.718zM7.058 29.736l-1.018-3.798 7.597 2.036-6.579 1.762z" />
    </svg>
  );
}

export default function ArvoresResponsavel() {
  const [arvores, setArvores] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [visao, setVisao] = useState("arvores");
  const [fotos, setFotos] = useState([]);
  const [carregandoFotos, setCarregandoFotos] = useState(false);

  const { responsavel, logout } = useAcessoTemporario();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/api/arvores", { params: { id_responsavel_legal: responsavel.id } })
      .then((res) => setArvores(res.data.arvores ?? []))
      .finally(() => setCarregando(false));
  }, [responsavel.id]);

  async function buscarFotos() {
    setVisao("fotos");
    if (carregando) return;

    setCarregandoFotos(true);
    try {
      const respostas = await Promise.all(
        arvores.map((arvore) =>
          api.get("/api/galeria", { params: { arvore_id: arvore.id } }),
        ),
      );
      const mapa = new Map();
      respostas.forEach((res) => {
        (res.data.fotos ?? []).forEach((foto) => mapa.set(foto.id, foto));
      });
      setFotos(Array.from(mapa.values()));
    } finally {
      setCarregandoFotos(false);
    }
  }

  function handleSair() {
    logout();
    navigate("/acesso-temporario", { replace: true });
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-forest-900">
          {visao === "fotos" ? "Suas fotos" : "Suas árvores"}
        </h1>
        <button
          type="button"
          onClick={handleSair}
          className="rounded-lg border border-forest-300 px-3 py-2 text-sm font-semibold text-forest-700 transition hover:bg-forest-100"
        >
          Sair
        </button>
      </div>

      <div className="mb-6 flex gap-3">
        <IconButton
          icon={<IconeArvore />}
          label="Árvores"
          onClick={() => setVisao("arvores")}
          active={visao === "arvores"}
          showPlus={false}
        />
        <IconButton
          icon={<IconeMinhasFotos />}
          label="Buscar suas fotos"
          onClick={buscarFotos}
          active={visao === "fotos"}
          showPlus={false}
        />
      </div>

      {visao === "arvores" &&
        (carregando ? <Loading /> : <ListaArvores arvores={arvores} />)}
      {visao === "fotos" &&
        (carregandoFotos ? <Loading /> : <GaleriaFotos fotos={fotos} />)}
    </div>
  );
}
