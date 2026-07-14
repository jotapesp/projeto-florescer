import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Link } from "react-router-dom";
import { iconeArvore } from "../utils/iconeLocalizacao";
import { FIGUEIRAO } from "../constants/localizacaoPadrao";

function AjustarVisao({ pontos }) {
  const map = useMap();

  useEffect(() => {
    if (pontos.length === 0) {
      map.setView(FIGUEIRAO, 12);
    } else if (pontos.length === 1) {
      map.setView(pontos[0], 15);
    } else {
      map.fitBounds(pontos, { padding: [30, 30] });
    }
  }, [map, pontos]);

  return null;
}

export default function MapaTodasArvores({ arvores }) {
  const arvoresComLocalizacao = arvores.filter(
    (arvore) => arvore.latitude != null && arvore.longitude != null,
  );
  const pontos = arvoresComLocalizacao.map((arvore) => [
    arvore.latitude,
    arvore.longitude,
  ]);

  return (
    <MapContainer
      center={FIGUEIRAO}
      zoom={12}
      scrollWheelZoom={false}
      className="h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {arvoresComLocalizacao.length === 0 ? (
        <Marker position={FIGUEIRAO} icon={iconeArvore(true)} interactive={false} />
      ) : (
        arvoresComLocalizacao.map((arvore) => (
          <Marker
            key={arvore.id}
            position={[arvore.latitude, arvore.longitude]}
            icon={iconeArvore(arvore.status_viva)}
          >
            <Popup>
              <div className="flex flex-col items-center gap-2 text-center">
                {arvore.url_foto_inicial && (
                  <img
                    src={arvore.url_foto_inicial}
                    alt={`Árvore de ${arvore.nome_crianca}`}
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                )}
                <div>
                  <p className="font-semibold text-forest-900">{arvore.especie}</p>
                  <p className="text-sm text-forest-700">{arvore.nome_crianca}</p>
                </div>
                <Link
                  to={`/arvore/${arvore.id}`}
                  className="text-sm font-semibold text-forest-700 underline"
                >
                  Abrir página
                </Link>
              </div>
            </Popup>
          </Marker>
        ))
      )}

      <AjustarVisao pontos={pontos} />
    </MapContainer>
  );
}
