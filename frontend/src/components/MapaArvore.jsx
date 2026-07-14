import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { iconeArvore } from "../utils/iconeLocalizacao";

function AjustarTamanho() {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map]);

  return null;
}

export default function MapaArvore({ latitude, longitude, statusViva }) {
  const posicao = [latitude, longitude];

  return (
    <MapContainer
      center={posicao}
      zoom={15}
      scrollWheelZoom={false}
      className="h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={posicao} icon={iconeArvore(statusViva)} />
      <AjustarTamanho />
    </MapContainer>
  );
}
