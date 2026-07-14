import L from "leaflet";
import treePin from "../assets/tree_pin.svg";
import deadTree from "../assets/dead-tree2.svg";

export const iconeArvoreViva = L.icon({
  iconUrl: treePin,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

export const iconeArvoreMorta = L.icon({
  iconUrl: deadTree,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

export function iconeArvore(statusViva) {
  return statusViva === false ? iconeArvoreMorta : iconeArvoreViva;
}
