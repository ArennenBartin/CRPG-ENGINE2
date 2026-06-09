import type {
  ObjectData,
  ObjectDecalData,
  ObjectMaterialData,
} from "../schema/game";

export type ResolvedObjectMaterial = {
  id: string;
  name: string;
  color: string;
  emissive: string;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
  roughness: number;
  metalness: number;
};

export const DECAL_KIND_PRESETS: Record<
  ObjectDecalData["kind"],
  { label: string; color: string; opacity: number; emissive: boolean }
> = {
  blood: {
    label: "Blood",
    color: "#8A0006",
    opacity: 0.82,
    emissive: false,
  },
  crack: {
    label: "Crack",
    color: "#100D14",
    opacity: 0.72,
    emissive: false,
  },
  marble_vein: {
    label: "Marble Vein",
    color: "#7C7480",
    opacity: 0.5,
    emissive: false,
  },
  inscription: {
    label: "Inscription",
    color: "#F3B341",
    opacity: 0.72,
    emissive: true,
  },
  grid_glow: {
    label: "Grid Glow",
    color: "#70E8FF",
    opacity: 0.86,
    emissive: true,
  },
  custom: {
    label: "Custom",
    color: "#E5E9F0",
    opacity: 0.7,
    emissive: false,
  },
};

export const isHexColor = (value?: string) =>
  /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value || "");

export const normalizeMaterialRef = (value?: string) =>
  (value || "").trim() || "#A3BE8C";

export const getMaterialDisplayName = (materialRef: string) =>
  isHexColor(materialRef) ? materialRef.toUpperCase() : materialRef;

export const createDefaultMaterialSetting = (
  materialRef: string,
): ObjectMaterialData => ({
  id: normalizeMaterialRef(materialRef),
  name: getMaterialDisplayName(normalizeMaterialRef(materialRef)),
  color: isHexColor(materialRef) ? normalizeMaterialRef(materialRef) : "#A3BE8C",
  emissive: "#000000",
  emissive_intensity: 0,
  opacity: 1,
  transparent: false,
  roughness: 0.7,
  metalness: 0.02,
});

export const getObjectMaterialRefs = (object: ObjectData) => {
  const refs = new Set<string>();

  (object.materials || []).forEach((material) =>
    refs.add(normalizeMaterialRef(material)),
  );
  (object.mesh?.material_slots || []).forEach((material) =>
    refs.add(normalizeMaterialRef(material)),
  );
  object.mesh?.faces.forEach((face) =>
    refs.add(normalizeMaterialRef(face.material)),
  );
  object.parts.forEach((part) =>
    refs.add(normalizeMaterialRef(part.material)),
  );
  (object.material_settings || []).forEach((material) =>
    refs.add(normalizeMaterialRef(material.id)),
  );

  return Array.from(refs).filter(Boolean);
};

export const resolveObjectMaterial = (
  object: ObjectData | null | undefined,
  materialRef?: string,
): ResolvedObjectMaterial => {
  const ref = normalizeMaterialRef(
    materialRef ||
      object?.materials?.[0] ||
      object?.mesh?.material_slots?.[0] ||
      object?.material_settings?.[0]?.id,
  );
  const setting = object?.material_settings?.find(
    (candidate) =>
      candidate.id === ref ||
      candidate.name === ref ||
      candidate.color.toLowerCase() === ref.toLowerCase(),
  );
  const fallback = createDefaultMaterialSetting(ref);
  const material = setting || fallback;
  const color = isHexColor(material.color)
    ? material.color
    : isHexColor(ref)
      ? ref
      : fallback.color;
  const opacity = Math.max(0.02, Math.min(1, Number(material.opacity ?? 1)));

  return {
    id: material.id || ref,
    name: material.name || getMaterialDisplayName(ref),
    color,
    emissive: isHexColor(material.emissive) ? material.emissive : "#000000",
    emissiveIntensity: Math.max(0, Number(material.emissive_intensity || 0)),
    opacity,
    transparent: Boolean(material.transparent) || opacity < 1,
    roughness: Math.max(0, Math.min(1, Number(material.roughness ?? 0.7))),
    metalness: Math.max(0, Math.min(1, Number(material.metalness ?? 0.02))),
  };
};

export const getMaterialBudgetWarnings = (object: ObjectData) => {
  const refs = getObjectMaterialRefs(object);
  const settings = object.material_settings || [];
  const uniqueMaterialCount = refs.length;
  const transparentCount = settings.filter(
    (material) => material.transparent || material.opacity < 1,
  ).length;
  const emissiveCount = settings.filter(
    (material) => Number(material.emissive_intensity || 0) > 0,
  ).length;
  const decalCount = object.decals?.length || 0;
  const warnings: string[] = [];

  if (uniqueMaterialCount > 8) {
    warnings.push(`${uniqueMaterialCount} material refs may create extra draw calls.`);
  }
  if (transparentCount > 4) {
    warnings.push(`${transparentCount} transparent materials can sort poorly in-game.`);
  }
  if (emissiveCount > 4) {
    warnings.push(`${emissiveCount} emissive materials can overpower the low-light scene.`);
  }
  if (decalCount > 16) {
    warnings.push(`${decalCount} decals is above the current prop budget.`);
  }

  return warnings;
};
