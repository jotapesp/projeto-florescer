import L from "leaflet";
import treePin from "../assets/tree_pin.svg";

const iconeLocalizacao = L.icon({
  iconUrl: treePin,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

export default iconeLocalizacao;
