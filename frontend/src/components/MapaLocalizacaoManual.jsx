import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import { iconeArvoreViva } from "../utils/iconeLocalizacao";

function AjustarTamanho() {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map]);

  return null;
}

export default function MapaLocalizacaoManual({
  latitudeInicial,
  longitudeInicial,
  zoom,
  onMover,
}) {
  const [posicao, setPosicao] = useState([latitudeInicial, longitudeInicial]);

  function handleDragEnd(event) {
    const { lat, lng } = event.target.getLatLng();
    setPosicao([lat, lng]);
    onMover(lat, lng);
  }

  return (
    <MapContainer
      center={posicao}
      zoom={zoom}
      scrollWheelZoom={false}
      className="h-full w-full rounded-lg"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker
        position={posicao}
        icon={iconeArvoreViva}
        draggable
        eventHandlers={{ dragend: handleDragEnd }}
      />
      <AjustarTamanho />
    </MapContainer>
  );
}
