import { Color, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from "three";

/** Materials are created once and shared by every mesh. */
export const materials = {
  shell: new MeshPhysicalMaterial({ color: "#F7F2E8", roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.28 }),
  joint: new MeshStandardMaterial({ color: "#111111", roughness: 0.5, metalness: 0.65 }),
  visor: new MeshPhysicalMaterial({ color: "#0c0c0c", roughness: 0.18, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
  eye: new MeshBasicMaterial({ color: "#D9541E", toneMapped: false }),
  chest: new MeshBasicMaterial({ color: "#D9541E", toneMapped: false }),
  glowOuter: new MeshBasicMaterial({ color: "#D9541E", transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false }),
  glowCore: new MeshBasicMaterial({ color: "#F3EEE3", transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }),
  digitalArcOuter: new MeshBasicMaterial({ color: "#D9541E", transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }),
  digitalArcCore: new MeshBasicMaterial({ color: "#FFF9EE", toneMapped: false }),
  groundShadow: new MeshBasicMaterial({ color: "#171310", transparent: true, opacity: 0.16, depthWrite: false }),
};

export const COLOR_OFF = new Color("#2a1208");
export const COLOR_ON = new Color("#D9541E");
