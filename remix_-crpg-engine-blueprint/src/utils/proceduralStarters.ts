import type {
  ObjectData,
  ObjectDecalData,
  ObjectMaterialData,
  ObjectPart,
} from "../schema/game";
import {
  createMeshFromParts,
  getMeshBounds,
  type Vec3,
} from "./meshModel";

export type ProceduralStarterKind =
  | "monolith"
  | "statue"
  | "shrine"
  | "church_wall"
  | "marble_path"
  | "river_altar"
  | "glass_growth"
  | "basement_clutter";

export const PROCEDURAL_STARTERS: {
  kind: ProceduralStarterKind;
  label: string;
}[] = [
  { kind: "monolith", label: "Monolith" },
  { kind: "statue", label: "Statue" },
  { kind: "shrine", label: "Shrine" },
  { kind: "church_wall", label: "Church Wall" },
  { kind: "marble_path", label: "Marble Path" },
  { kind: "river_altar", label: "River Altar" },
  { kind: "glass_growth", label: "Glass Growth" },
  { kind: "basement_clutter", label: "Basement Clutter" },
];

const MATERIALS = {
  blackStone: {
    id: "mat_black_star_stone",
    name: "Black-Star Stone",
    color: "#100D14",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.82,
    metalness: 0.03,
  },
  oldMarble: {
    id: "mat_old_marble",
    name: "Old Marble",
    color: "#D8D1C8",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.55,
    metalness: 0.02,
  },
  paleMarble: {
    id: "mat_pale_marble",
    name: "Pale Marble",
    color: "#F4EFE7",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.48,
    metalness: 0.02,
  },
  gridGlow: {
    id: "mat_grid_glow",
    name: "Grid Glow",
    color: "#70E8FF",
    emissive: "#70E8FF",
    emissive_intensity: 1.3,
    opacity: 0.72,
    transparent: true,
    roughness: 0.2,
    metalness: 0,
  },
  riverWater: {
    id: "mat_river_teal_water",
    name: "River Teal Water",
    color: "#237C86",
    emissive: "#237C86",
    emissive_intensity: 0.3,
    opacity: 0.62,
    transparent: true,
    roughness: 0.18,
    metalness: 0,
  },
  churchGold: {
    id: "mat_church_gold",
    name: "Church Gold",
    color: "#F3B341",
    emissive: "#F3B341",
    emissive_intensity: 0.35,
    opacity: 1,
    transparent: false,
    roughness: 0.36,
    metalness: 0.25,
  },
  blood: {
    id: "mat_old_blood",
    name: "Old Blood",
    color: "#8A0006",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.74,
    metalness: 0,
  },
  deadWood: {
    id: "mat_dead_wood",
    name: "Dead Wood",
    color: "#4D382D",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.86,
    metalness: 0,
  },
  blackSoil: {
    id: "mat_black_soil",
    name: "Black Soil",
    color: "#1F1815",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.94,
    metalness: 0,
  },
  bone: {
    id: "mat_bone",
    name: "Bone",
    color: "#C9C1AA",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.72,
    metalness: 0,
  },
  robePurple: {
    id: "mat_robe_purple",
    name: "Robe Purple",
    color: "#4100C2",
    emissive: "#000000",
    emissive_intensity: 0,
    opacity: 1,
    transparent: false,
    roughness: 0.7,
    metalness: 0.02,
  },
} satisfies Record<string, ObjectMaterialData>;

const material = (key: keyof typeof MATERIALS) => MATERIALS[key].id;

const box = (
  name: string,
  position: Vec3,
  size: Vec3,
  materialKey: keyof typeof MATERIALS,
  rotation: Vec3 = [0, 0, 0],
): ObjectPart => ({
  shape: "box",
  name,
  position,
  rotation,
  size,
  material: material(materialKey),
});

const cylinder = (
  name: string,
  position: Vec3,
  diameter: number,
  height: number,
  materialKey: keyof typeof MATERIALS,
  segments = 10,
  rotation: Vec3 = [0, 0, 0],
): ObjectPart => ({
  shape: "cylinder",
  name,
  position,
  rotation,
  size: [diameter, height, diameter],
  segments,
  material: material(materialKey),
});

const cone = (
  name: string,
  position: Vec3,
  diameter: number,
  height: number,
  materialKey: keyof typeof MATERIALS,
  segments = 5,
  rotation: Vec3 = [0, 0, 0],
): ObjectPart => ({
  shape: "cone",
  name,
  position,
  rotation,
  size: [diameter, height, diameter],
  segments,
  material: material(materialKey),
});

const sphere = (
  name: string,
  position: Vec3,
  size: Vec3,
  materialKey: keyof typeof MATERIALS,
): ObjectPart => ({
  shape: "sphere",
  name,
  position,
  rotation: [0, 0, 0],
  size,
  material: material(materialKey),
});

const rectFootprint = (width: number, depth: number) => {
  const minX = -Math.floor(width / 2);
  const minZ = -Math.floor(depth / 2);
  const footprint: [number, number][] = [];

  for (let x = minX; x < minX + width; x++) {
    for (let z = minZ; z < minZ + depth; z++) {
      footprint.push([x, z]);
    }
  }

  return footprint;
};

const decal = (
  id: string,
  kind: ObjectDecalData["kind"],
  position: Vec3,
  rotation: Vec3,
  size: [number, number],
  color: string,
  opacity: number,
  emissive = false,
): ObjectDecalData => ({
  id,
  name: id.replace(/^decal_/, "").replace(/_/g, " "),
  kind,
  position,
  rotation,
  size,
  color,
  opacity,
  emissive,
});

const baseObject = ({
  id,
  kind,
  displayName,
  category = "procedural",
  tags,
  parts,
  decals,
  materialKeys,
  footprint,
  collisionProfile = "custom_footprint",
}: {
  id?: string;
  kind: ProceduralStarterKind;
  displayName: string;
  category?: string;
  tags: string[];
  parts: ObjectPart[];
  decals: ObjectDecalData[];
  materialKeys: (keyof typeof MATERIALS)[];
  footprint: [number, number][];
  collisionProfile?: ObjectData["collision"]["profile"];
}): ObjectData => {
  const unique = Date.now();
  const materials = materialKeys.map(material);
  const sourceObject: ObjectData = {
    id: id || `obj_${kind}_${unique}`,
    display_name: displayName,
    category,
    tags: ["procedural", kind, ...tags],
    origin: "center_floor",
    bounds: [1, 1, 1],
    materials,
    material_settings: materialKeys.map((key) => MATERIALS[key]),
    model_kind: "mesh",
    parts,
    decals,
    reference_images: [],
    collision: {
      profile: collisionProfile,
      footprint,
    },
  };
  const mesh = createMeshFromParts(sourceObject);

  return {
    ...sourceObject,
    bounds: getMeshBounds(mesh),
    mesh,
  };
};

const createMonolith = () => {
  const parts: ObjectPart[] = [
    box("base_slab", [0, 0.1, 0], [1.8, 0.2, 1.2], "blackStone"),
    box("lower_step", [0, 0.28, 0], [1.45, 0.16, 0.9], "oldMarble"),
    box("standing_black_star", [0, 1.62, 0], [0.92, 2.68, 0.42], "blackStone"),
    box("left_edge_rib", [-0.54, 1.55, 0.03], [0.08, 2.42, 0.5], "oldMarble"),
    box("right_edge_rib", [0.54, 1.55, 0.03], [0.08, 2.42, 0.5], "oldMarble"),
    box("top_cap", [0, 3.02, 0], [1.04, 0.18, 0.5], "blackStone"),
    box("grid_inlay", [0, 1.66, 0.235], [0.56, 1.82, 0.035], "gridGlow"),
  ];

  return baseObject({
    kind: "monolith",
    displayName: "Black-Star Monolith Starter",
    tags: ["monolith", "interactable", "grid"],
    parts,
    decals: [
      decal("decal_grid_lines", "grid_glow", [0, 1.7, 0.264], [0, 0, 0], [0.62, 1.72], "#70E8FF", 0.82, true),
      decal("decal_gold_inscription", "inscription", [0, 2.44, 0.266], [0, 0, 0], [0.48, 0.34], "#F3B341", 0.78, true),
    ],
    materialKeys: ["blackStone", "oldMarble", "gridGlow", "churchGold"],
    footprint: rectFootprint(2, 2),
  });
};

const createStatue = () => {
  const parts: ObjectPart[] = [
    box("plinth_low", [0, 0.12, 0], [1.85, 0.24, 1.45], "oldMarble"),
    box("plinth_high", [0, 0.34, 0], [1.34, 0.2, 1.0], "paleMarble"),
    cylinder("robe_column", [0, 0.98, 0], 0.72, 1.12, "oldMarble", 8),
    cone("hooded_robes", [0, 1.56, 0], 0.92, 1.05, "robePurple", 7),
    sphere("blank_face", [0, 2.24, 0.03], [0.42, 0.5, 0.42], "paleMarble"),
    box("left_sleeve", [-0.48, 1.48, 0.02], [0.22, 0.82, 0.24], "oldMarble", [0, 0, -0.22]),
    box("right_sleeve", [0.48, 1.48, 0.02], [0.22, 0.82, 0.24], "oldMarble", [0, 0, 0.22]),
    box("halo_back", [0, 2.21, -0.13], [0.9, 0.12, 0.08], "churchGold"),
    box("halo_cross", [0, 2.21, -0.13], [0.12, 0.78, 0.08], "churchGold"),
  ];

  return baseObject({
    kind: "statue",
    displayName: "Veiled Intercessor Statue Starter",
    tags: ["statue", "interactable", "church"],
    parts,
    decals: [
      decal("decal_cracked_face", "crack", [0.08, 2.25, 0.245], [0, 0, 0], [0.28, 0.18], "#100D14", 0.62),
      decal("decal_plinth_vein", "marble_vein", [0, 0.455, 0.51], [0, 0, 0], [0.92, 0.18], "#7C7480", 0.46),
    ],
    materialKeys: ["oldMarble", "paleMarble", "robePurple", "churchGold"],
    footprint: rectFootprint(2, 2),
  });
};

const createShrine = () => {
  const parts: ObjectPart[] = [
    box("shrine_floor", [0, 0.08, 0], [2.4, 0.16, 1.4], "blackStone"),
    box("altar_block", [0, 0.42, 0.15], [1.05, 0.48, 0.56], "oldMarble"),
    cylinder("left_column", [-0.78, 0.9, -0.2], 0.18, 1.45, "paleMarble", 8),
    cylinder("right_column", [0.78, 0.9, -0.2], 0.18, 1.45, "paleMarble", 8),
    box("lintel", [0, 1.66, -0.2], [1.84, 0.22, 0.3], "blackStone"),
    cone("left_flame", [-0.4, 0.82, 0.42], 0.18, 0.34, "gridGlow", 6),
    cone("right_flame", [0.4, 0.82, 0.42], 0.18, 0.34, "gridGlow", 6),
    box("gold_bowl", [0, 0.72, 0.42], [0.42, 0.12, 0.2], "churchGold"),
  ];

  return baseObject({
    kind: "shrine",
    displayName: "Black-Star Shrine Starter",
    tags: ["shrine", "altar", "interactable"],
    parts,
    decals: [
      decal("decal_altar_blood", "blood", [0, 0.97, 0.43], [-Math.PI / 2, 0, 0], [0.46, 0.28], "#8A0006", 0.78),
      decal("decal_lintel_inscription", "inscription", [0, 1.66, -0.045], [0, 0, 0], [0.72, 0.2], "#F3B341", 0.7, true),
    ],
    materialKeys: ["blackStone", "oldMarble", "paleMarble", "gridGlow", "churchGold", "blood"],
    footprint: rectFootprint(3, 2),
  });
};

const createChurchWall = () => {
  const parts: ObjectPart[] = [
    box("wall_core", [0, 1.0, 0], [3.05, 2.0, 0.32], "blackStone"),
    box("left_buttress", [-1.28, 0.92, 0.08], [0.28, 1.84, 0.56], "oldMarble"),
    box("right_buttress", [1.28, 0.92, 0.08], [0.28, 1.84, 0.56], "oldMarble"),
    box("top_course", [0, 2.08, 0.02], [3.24, 0.24, 0.44], "oldMarble"),
    box("window_glow", [0, 1.18, 0.18], [0.62, 1.04, 0.035], "gridGlow"),
    box("window_bar_v", [0, 1.18, 0.225], [0.07, 1.0, 0.06], "blackStone"),
    box("window_bar_h", [0, 1.18, 0.226], [0.62, 0.07, 0.06], "blackStone"),
  ];

  return baseObject({
    kind: "church_wall",
    displayName: "Black-Star Church Wall Starter",
    tags: ["wall", "church", "blocking"],
    parts,
    decals: [
      decal("decal_wall_crack_left", "crack", [-0.8, 1.36, 0.185], [0, 0, 0.2], [0.68, 0.2], "#100D14", 0.66),
      decal("decal_window_grid", "grid_glow", [0, 1.18, 0.24], [0, 0, 0], [0.62, 1.02], "#70E8FF", 0.78, true),
    ],
    materialKeys: ["blackStone", "oldMarble", "gridGlow"],
    footprint: rectFootprint(3, 1),
  });
};

const createMarblePath = () => {
  const parts: ObjectPart[] = [
    box("path_slab_left", [-1, 0.04, 0], [0.96, 0.08, 0.96], "paleMarble"),
    box("path_slab_center", [0, 0.045, 0], [0.98, 0.09, 0.98], "oldMarble"),
    box("path_slab_right", [1, 0.04, 0], [0.96, 0.08, 0.96], "paleMarble"),
    box("dark_mortar_left", [-0.5, 0.09, 0], [0.04, 0.035, 1.0], "blackStone"),
    box("dark_mortar_right", [0.5, 0.09, 0], [0.04, 0.035, 1.0], "blackStone"),
  ];

  return baseObject({
    kind: "marble_path",
    displayName: "Veined Marble Path Starter",
    tags: ["path", "floor", "walkable"],
    parts,
    decals: [
      decal("decal_vein_left", "marble_vein", [-1, 0.102, 0.05], [-Math.PI / 2, 0, -0.2], [0.82, 0.2], "#7C7480", 0.5),
      decal("decal_vein_center", "marble_vein", [0, 0.108, -0.04], [-Math.PI / 2, 0, 0.16], [0.86, 0.18], "#7C7480", 0.48),
      decal("decal_vein_right", "marble_vein", [1, 0.102, 0.02], [-Math.PI / 2, 0, -0.34], [0.76, 0.16], "#7C7480", 0.44),
    ],
    materialKeys: ["paleMarble", "oldMarble", "blackStone"],
    footprint: rectFootprint(3, 1),
    collisionProfile: "walkable_support",
  });
};

const createRiverAltar = () => {
  const parts: ObjectPart[] = [
    cylinder("round_base", [0, 0.12, 0], 1.8, 0.24, "blackStone", 12),
    cylinder("marble_ring", [0, 0.28, 0], 1.42, 0.18, "oldMarble", 12),
    cylinder("water_basin", [0, 0.42, 0], 1.0, 0.12, "riverWater", 12),
    box("front_step", [0, 0.15, 0.92], [1.08, 0.18, 0.48], "paleMarble"),
    cylinder("left_marker", [-0.68, 0.62, -0.34], 0.16, 0.7, "churchGold", 7),
    cylinder("right_marker", [0.68, 0.62, -0.34], 0.16, 0.7, "churchGold", 7),
    cone("river_spark", [0, 0.68, 0], 0.3, 0.42, "gridGlow", 7),
  ];

  return baseObject({
    kind: "river_altar",
    displayName: "River Altar Starter",
    tags: ["altar", "river", "interactable"],
    parts,
    decals: [
      decal("decal_basin_grid", "grid_glow", [0, 0.5, 0], [-Math.PI / 2, 0, 0], [0.88, 0.88], "#70E8FF", 0.64, true),
      decal("decal_step_blood", "blood", [0.08, 0.26, 0.93], [-Math.PI / 2, 0, -0.18], [0.34, 0.2], "#8A0006", 0.62),
    ],
    materialKeys: ["blackStone", "oldMarble", "paleMarble", "riverWater", "churchGold", "gridGlow", "blood"],
    footprint: rectFootprint(2, 2),
  });
};

const createGlassGrowth = () => {
  const parts: ObjectPart[] = [
    box("black_soil_clump", [0, 0.08, 0], [1.12, 0.16, 0.92], "blackSoil"),
    cone("main_shard", [0, 0.78, 0], 0.42, 1.4, "gridGlow", 5, [0.12, 0, 0.08]),
    cone("left_shard", [-0.32, 0.48, 0.12], 0.28, 0.9, "gridGlow", 5, [-0.18, 0.1, -0.28]),
    cone("right_shard", [0.34, 0.42, -0.16], 0.24, 0.78, "gridGlow", 5, [0.22, -0.2, 0.3]),
    cone("rear_shard", [0.08, 0.36, -0.36], 0.22, 0.7, "gridGlow", 5, [0.28, 0.12, 0]),
    cylinder("old_stone_root", [0.04, 0.18, 0.12], 0.22, 0.32, "blackStone", 6, [Math.PI / 2, 0.2, 0]),
  ];

  return baseObject({
    kind: "glass_growth",
    displayName: "Grid Glass Growth Starter",
    tags: ["glass", "grid", "hazard"],
    parts,
    decals: [
      decal("decal_soil_glow", "grid_glow", [0, 0.18, 0], [-Math.PI / 2, 0, 0], [0.92, 0.72], "#70E8FF", 0.58, true),
    ],
    materialKeys: ["blackSoil", "gridGlow", "blackStone"],
    footprint: rectFootprint(1, 1),
  });
};

const createBasementClutter = () => {
  const parts: ObjectPart[] = [
    box("dark_floor_scrap", [0, 0.04, 0], [1.7, 0.08, 1.2], "blackSoil"),
    box("broken_crate", [-0.42, 0.28, -0.2], [0.58, 0.4, 0.48], "deadWood", [0, 0.18, 0]),
    box("crate_lid", [-0.44, 0.52, -0.2], [0.64, 0.08, 0.52], "deadWood", [0.08, 0.28, -0.12]),
    cylinder("left_candle", [0.34, 0.28, 0.22], 0.12, 0.38, "paleMarble", 6),
    cone("left_candle_flame", [0.34, 0.58, 0.22], 0.11, 0.2, "churchGold", 6),
    cylinder("jar", [0.62, 0.24, -0.2], 0.26, 0.38, "oldMarble", 7),
    box("bone_one", [0.0, 0.16, 0.42], [0.58, 0.07, 0.08], "bone", [0, 0.44, 0]),
    box("bone_two", [0.18, 0.18, 0.5], [0.5, 0.06, 0.07], "bone", [0, -0.58, 0]),
    box("purple_cloth", [0.18, 0.115, -0.32], [0.78, 0.05, 0.44], "robePurple", [0, -0.18, 0]),
  ];

  return baseObject({
    kind: "basement_clutter",
    displayName: "Pagan Basement Clutter Starter",
    tags: ["clutter", "basement", "ritual"],
    parts,
    decals: [
      decal("decal_blood_smear", "blood", [0.02, 0.13, 0.1], [-Math.PI / 2, 0, 0.32], [0.48, 0.3], "#8A0006", 0.7),
      decal("decal_floor_scratch", "crack", [-0.36, 0.13, 0.34], [-Math.PI / 2, 0, -0.2], [0.5, 0.16], "#100D14", 0.56),
    ],
    materialKeys: ["blackSoil", "deadWood", "paleMarble", "churchGold", "oldMarble", "bone", "robePurple", "blood"],
    footprint: rectFootprint(2, 2),
  });
};

export const createProceduralStarter = (
  kind: ProceduralStarterKind,
): ObjectData => {
  switch (kind) {
    case "monolith":
      return createMonolith();
    case "statue":
      return createStatue();
    case "shrine":
      return createShrine();
    case "church_wall":
      return createChurchWall();
    case "marble_path":
      return createMarblePath();
    case "river_altar":
      return createRiverAltar();
    case "glass_growth":
      return createGlassGrowth();
    case "basement_clutter":
    default:
      return createBasementClutter();
  }
};

const overrideObject = (
  object: ObjectData,
  updates: Partial<ObjectData> & { id: string; display_name: string },
): ObjectData => ({
  ...object,
  ...updates,
  tags: updates.tags || object.tags,
  materials: updates.materials || object.materials,
  material_settings: updates.material_settings || object.material_settings,
  parts: updates.parts || object.parts,
  decals: updates.decals || object.decals,
  mesh: updates.mesh || object.mesh,
  reference_images: updates.reference_images || object.reference_images,
  collision: updates.collision || object.collision,
});

const createFloorStone = () => {
  const base = createMarblePath();
  return overrideObject(base, {
    id: "obj_floor_stone",
    display_name: "Veined Marble Pathway",
    category: "structure",
    tags: ["tile", "floor", "path", "marble"],
    collision: { profile: "none", footprint: [[0, 0]] },
  });
};

const createFloorDirt = () =>
  baseObject({
    id: "obj_floor_dirt",
    kind: "basement_clutter",
    displayName: "Black Soil Floor",
    category: "structure",
    tags: ["tile", "floor", "soil"],
    parts: [
      box("soil_slab", [0, 0.035, 0], [1, 0.07, 1], "blackSoil"),
      box("buried_root", [-0.18, 0.085, 0.16], [0.54, 0.025, 0.06], "deadWood", [0, 0.52, 0]),
      box("dull_stone", [0.31, 0.09, -0.26], [0.18, 0.035, 0.14], "blackStone", [0, -0.28, 0]),
    ],
    decals: [
      decal("decal_soil_scratch", "crack", [-0.18, 0.104, 0.06], [-Math.PI / 2, 0, 0.34], [0.5, 0.14], "#100D14", 0.46),
    ],
    materialKeys: ["blackSoil", "deadWood", "blackStone"],
    footprint: [[0, 0]],
    collisionProfile: "none",
  });

const createFloorWood = () =>
  baseObject({
    id: "obj_floor_wood",
    kind: "basement_clutter",
    displayName: "Dark Wooden Floor",
    category: "structure",
    tags: ["tile", "floor", "wood"],
    parts: [
      box("board_west", [-0.26, 0.035, 0], [0.48, 0.07, 1], "deadWood"),
      box("board_east", [0.25, 0.038, 0], [0.48, 0.075, 1], "deadWood"),
      box("black_gap", [0, 0.08, 0], [0.04, 0.035, 1], "blackStone"),
      box("cross_scar", [0.18, 0.092, -0.18], [0.52, 0.02, 0.04], "blackStone", [0, 0.36, 0]),
    ],
    decals: [
      decal("decal_old_blood_smear", "blood", [-0.2, 0.104, 0.28], [-Math.PI / 2, 0, -0.22], [0.28, 0.16], "#8A0006", 0.48),
    ],
    materialKeys: ["deadWood", "blackStone", "blood"],
    footprint: [[0, 0]],
    collisionProfile: "none",
  });

const createWaterTile = () =>
  baseObject({
    id: "obj_water",
    kind: "river_altar",
    displayName: "Black River Water",
    category: "structure",
    tags: ["tile", "water", "river"],
    parts: [
      box("black_depth", [0, 0.015, 0], [1, 0.03, 1], "blackStone"),
      box("teal_surface", [0, 0.04, 0], [0.96, 0.018, 0.96], "riverWater"),
      box("blood_thread", [0.22, 0.06, -0.22], [0.48, 0.012, 0.05], "blood", [0, -0.34, 0]),
      box("cold_sheen", [-0.18, 0.065, 0.18], [0.52, 0.012, 0.04], "gridGlow", [0, 0.28, 0]),
    ],
    decals: [
      decal("decal_water_grid_reflection", "grid_glow", [-0.05, 0.078, 0.02], [-Math.PI / 2, 0, 0.18], [0.72, 0.34], "#70E8FF", 0.38, true),
    ],
    materialKeys: ["blackStone", "riverWater", "blood", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createWallBrick = () => {
  const base = createChurchWall();
  const scaleParts = base.parts.map((part) => ({
    ...part,
    position: [part.position[0] * 0.34, part.position[1], part.position[2] * 0.75] as Vec3,
    size: [part.size[0] * 0.34, part.size[1], part.size[2] * 0.75] as Vec3,
  }));
  return baseObject({
    id: "obj_wall_brick",
    kind: "church_wall",
    displayName: "Black-Star Church Wall",
    category: "structure",
    tags: ["tile", "wall", "church"],
    parts: scaleParts,
    decals: base.decals.map((item) => ({
      ...item,
      position: [item.position[0] * 0.34, item.position[1], item.position[2] * 0.75] as Vec3,
      size: [item.size[0] * 0.55, item.size[1]] as [number, number],
    })),
    materialKeys: ["blackStone", "oldMarble", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });
};

const createWallStone = () =>
  baseObject({
    id: "obj_wall_stone",
    kind: "church_wall",
    displayName: "Old Stone Wall",
    category: "structure",
    tags: ["tile", "wall", "old_stone"],
    parts: [
      box("rough_core", [0, 0.9, 0], [1, 1.8, 0.52], "blackStone"),
      box("pale_patch", [-0.25, 1.16, 0.28], [0.38, 0.2, 0.05], "oldMarble"),
      box("broken_patch", [0.28, 0.72, 0.29], [0.32, 0.18, 0.05], "deadWood"),
      box("glass_vein", [-0.34, 0.78, 0.32], [0.055, 0.64, 0.04], "gridGlow", [0, 0, 0.22]),
    ],
    decals: [
      decal("decal_old_wall_crack", "crack", [0.12, 1.08, 0.35], [0, 0, -0.2], [0.62, 0.16], "#100D14", 0.62),
    ],
    materialKeys: ["blackStone", "oldMarble", "deadWood", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createMouthstoneGatePreset = () =>
  overrideObject(createMonolith(), {
    id: "obj_mouthstone_gate",
    display_name: "Mouthstone Exile Gate",
    category: "setpiece",
    tags: ["prop", "setpiece", "interactable", "monolith", "grid"],
    collision: {
      profile: "custom_footprint",
      footprint: rectFootprint(3, 3),
    },
  });

const createBleedingWitnessPreset = () =>
  overrideObject(createStatue(), {
    id: "obj_bleeding_witness",
    display_name: "Bleeding Witness Statue",
    category: "setpiece",
    tags: ["prop", "setpiece", "interactable", "statue", "church"],
    decals: [
      ...createStatue().decals,
      decal("decal_witness_blood", "blood", [0.08, 2.04, 0.252], [0, 0, 0], [0.2, 0.62], "#8A0006", 0.86),
      decal("decal_plinth_blood", "blood", [0.26, 0.54, 0.52], [0, 0, 0], [0.48, 0.18], "#8A0006", 0.7),
    ],
    material_settings: [
      ...createStatue().material_settings,
      MATERIALS.blood,
    ],
    materials: [
      ...createStatue().materials,
      material("blood"),
    ],
    collision: {
      profile: "custom_footprint",
      footprint: rectFootprint(3, 2),
    },
  });

const createTree = () =>
  baseObject({
    id: "obj_tree",
    kind: "glass_growth",
    displayName: "Black Pine With Glass Sap",
    category: "nature",
    tags: ["prop", "nature", "tree"],
    parts: [
      cylinder("split_trunk", [0, 0.52, 0], 0.22, 1.04, "deadWood", 7, [0.05, 0, -0.06]),
      cone("lower_needles", [0, 1.0, 0], 0.95, 0.9, "blackSoil", 7),
      cone("middle_needles", [0.02, 1.42, -0.03], 0.72, 0.74, "blackSoil", 7),
      cone("top_needles", [-0.02, 1.78, 0.02], 0.48, 0.58, "blackSoil", 7),
      cone("glass_sap", [0.16, 1.18, 0.22], 0.15, 0.42, "gridGlow", 5, [0.22, 0, -0.1]),
    ],
    decals: [
      decal("decal_tree_grid_sap", "grid_glow", [0.17, 1.26, 0.28], [0.08, 0, -0.1], [0.2, 0.42], "#70E8FF", 0.5, true),
    ],
    materialKeys: ["deadWood", "blackSoil", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createBush = () =>
  baseObject({
    id: "obj_bush",
    kind: "glass_growth",
    displayName: "Thorned Black Shrub",
    category: "nature",
    tags: ["prop", "nature", "bush"],
    parts: [
      sphere("main_shrub", [0, 0.34, 0], [0.62, 0.52, 0.62], "blackSoil"),
      sphere("left_shrub", [-0.26, 0.28, 0.1], [0.42, 0.34, 0.42], "blackSoil"),
      sphere("right_shrub", [0.25, 0.26, -0.12], [0.38, 0.32, 0.38], "blackSoil"),
      cone("glass_thorn", [0.1, 0.66, 0.14], 0.12, 0.36, "gridGlow", 5, [0.25, 0.1, -0.1]),
    ],
    decals: [],
    materialKeys: ["blackSoil", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createPew = () =>
  baseObject({
    id: "obj_pew",
    kind: "basement_clutter",
    displayName: "Dark Church Pew",
    category: "prop",
    tags: ["prop", "furniture", "church"],
    parts: [
      box("long_seat", [0, 0.28, 0.08], [1.1, 0.12, 0.42], "deadWood"),
      box("high_back", [0, 0.58, -0.16], [1.1, 0.58, 0.12], "deadWood", [-0.08, 0, 0]),
      box("left_end", [-0.58, 0.36, 0], [0.12, 0.54, 0.54], "blackStone"),
      box("right_end", [0.58, 0.36, 0], [0.12, 0.54, 0.54], "blackStone"),
      box("gold_wound", [0, 0.68, -0.225], [0.36, 0.05, 0.035], "churchGold"),
    ],
    decals: [
      decal("decal_pew_scratch", "crack", [0.18, 0.68, -0.248], [0, 0, 0.1], [0.5, 0.12], "#100D14", 0.55),
    ],
    materialKeys: ["deadWood", "blackStone", "churchGold"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createPodium = () =>
  baseObject({
    id: "obj_podium",
    kind: "shrine",
    displayName: "Witness Reading Podium",
    category: "prop",
    tags: ["prop", "furniture", "interactable"],
    parts: [
      box("black_foot", [0, 0.08, 0], [0.58, 0.16, 0.5], "blackStone"),
      cylinder("marble_stem", [0, 0.55, 0], 0.2, 0.9, "oldMarble", 7),
      box("slanted_top", [0, 1.05, -0.04], [0.72, 0.12, 0.48], "deadWood", [0.28, 0, 0]),
      box("open_book", [0, 1.16, -0.02], [0.52, 0.045, 0.34], "paleMarble", [0.28, 0, 0]),
      box("gold_marker", [0.16, 1.2, 0.02], [0.05, 0.02, 0.3], "churchGold", [0.28, 0.08, 0]),
    ],
    decals: [
      decal("decal_podium_inscription", "inscription", [-0.04, 1.205, 0.005], [0.28, 0, 0], [0.36, 0.14], "#F3B341", 0.58, true),
    ],
    materialKeys: ["blackStone", "oldMarble", "deadWood", "paleMarble", "churchGold"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createChest = () =>
  baseObject({
    id: "obj_chest",
    kind: "basement_clutter",
    displayName: "Blackwood Reliquary Chest",
    category: "prop",
    tags: ["prop", "container", "reliquary"],
    parts: [
      box("chest_body", [0, 0.28, 0], [0.74, 0.46, 0.48], "deadWood"),
      box("stone_lid", [0, 0.56, 0], [0.8, 0.14, 0.54], "blackStone"),
      box("gold_lock", [0, 0.38, 0.26], [0.16, 0.2, 0.05], "churchGold"),
      box("left_band", [-0.25, 0.38, 0.27], [0.06, 0.44, 0.05], "churchGold"),
      box("right_band", [0.25, 0.38, 0.27], [0.06, 0.44, 0.05], "churchGold"),
    ],
    decals: [
      decal("decal_chest_grid_lock", "grid_glow", [0, 0.39, 0.296], [0, 0, 0], [0.22, 0.22], "#70E8FF", 0.68, true),
    ],
    materialKeys: ["deadWood", "blackStone", "churchGold", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createBarrel = () =>
  baseObject({
    id: "obj_barrel",
    kind: "basement_clutter",
    displayName: "Tarred River Barrel",
    category: "prop",
    tags: ["prop", "container"],
    parts: [
      cylinder("barrel_body", [0, 0.36, 0], 0.54, 0.72, "deadWood", 9),
      cylinder("top_hoop", [0, 0.67, 0], 0.58, 0.06, "blackStone", 9),
      cylinder("lower_hoop", [0, 0.22, 0], 0.58, 0.06, "blackStone", 9),
      box("teal_leak", [0.22, 0.33, 0.25], [0.1, 0.28, 0.035], "riverWater", [0, 0, -0.1]),
    ],
    decals: [
      decal("decal_barrel_blood", "blood", [0.2, 0.26, 0.285], [0, 0, -0.1], [0.16, 0.28], "#8A0006", 0.52),
    ],
    materialKeys: ["deadWood", "blackStone", "riverWater", "blood"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createTable = () =>
  baseObject({
    id: "obj_table",
    kind: "basement_clutter",
    displayName: "Investigator's Dark Table",
    category: "prop",
    tags: ["prop", "furniture"],
    parts: [
      box("table_top", [0, 0.62, 0], [1.08, 0.12, 0.74], "deadWood"),
      box("leg_nw", [-0.45, 0.3, -0.28], [0.1, 0.6, 0.1], "deadWood"),
      box("leg_ne", [0.45, 0.3, -0.28], [0.1, 0.6, 0.1], "deadWood"),
      box("leg_sw", [-0.45, 0.3, 0.28], [0.1, 0.6, 0.1], "deadWood"),
      box("leg_se", [0.45, 0.3, 0.28], [0.1, 0.6, 0.1], "deadWood"),
      box("paper_stack", [-0.18, 0.71, 0.04], [0.34, 0.04, 0.28], "paleMarble", [0, 0.12, 0]),
      box("candle_stub", [0.32, 0.82, -0.16], [0.12, 0.22, 0.12], "paleMarble"),
      cone("candle_flame", [0.32, 1.0, -0.16], 0.1, 0.18, "churchGold", 6),
    ],
    decals: [
      decal("decal_table_inscription", "inscription", [-0.16, 0.745, 0.05], [-Math.PI / 2, 0, 0.12], [0.24, 0.12], "#100D14", 0.5),
    ],
    materialKeys: ["deadWood", "paleMarble", "churchGold", "blackStone"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createGrassTuft = () =>
  baseObject({
    id: "obj_grass_tuft",
    kind: "glass_growth",
    displayName: "Glass-Sick Grass Tuft",
    category: "nature",
    tags: ["prop", "nature", "grass"],
    parts: [
      cone("blade_a", [-0.16, 0.2, 0], 0.08, 0.42, "blackSoil", 4, [0.18, 0, 0.22]),
      cone("blade_b", [0.04, 0.25, 0.1], 0.08, 0.52, "blackSoil", 4, [-0.12, 0, -0.1]),
      cone("blade_c", [0.17, 0.22, -0.08], 0.07, 0.45, "blackSoil", 4, [0.14, 0, -0.24]),
      cone("glass_blade", [-0.02, 0.28, -0.03], 0.06, 0.58, "gridGlow", 4, [0.26, 0, 0.08]),
    ],
    decals: [],
    materialKeys: ["blackSoil", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "none",
  });

const createDeadTree = () =>
  baseObject({
    id: "obj_dead_tree",
    kind: "glass_growth",
    displayName: "Petrified Dead Tree",
    category: "nature",
    tags: ["prop", "nature", "dead_tree"],
    parts: [
      cylinder("crooked_trunk", [0, 0.62, 0], 0.22, 1.18, "deadWood", 7, [0.1, 0, -0.08]),
      box("branch_east", [0.28, 0.92, 0.02], [0.62, 0.09, 0.1], "deadWood", [0, 0.2, 0.48]),
      box("branch_west", [-0.22, 1.13, 0.08], [0.52, 0.08, 0.09], "deadWood", [0.2, -0.35, -0.38]),
      box("branch_back", [0.02, 1.28, -0.22], [0.1, 0.08, 0.48], "deadWood", [-0.42, 0.1, 0.1]),
      cone("glass_canker", [0.16, 0.72, 0.16], 0.12, 0.34, "gridGlow", 5, [0.2, 0, -0.1]),
    ],
    decals: [
      decal("decal_dead_tree_crack", "crack", [0.06, 0.84, 0.13], [0.08, 0, -0.08], [0.16, 0.58], "#100D14", 0.58),
    ],
    materialKeys: ["deadWood", "gridGlow", "blackStone"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createFenceStone = () =>
  baseObject({
    id: "obj_fence_stone",
    kind: "church_wall",
    displayName: "Mouthstone Boundary Fence",
    category: "structure",
    tags: ["prop", "fence", "mouthstone"],
    parts: [
      box("low_wall", [0, 0.28, 0], [1.08, 0.42, 0.28], "blackStone"),
      box("capstone", [0, 0.54, 0], [1.14, 0.14, 0.34], "oldMarble"),
      cylinder("left_post", [-0.44, 0.52, 0], 0.2, 0.86, "oldMarble", 7),
      cylinder("right_post", [0.44, 0.52, 0], 0.2, 0.86, "oldMarble", 7),
      box("grid_wire", [0, 0.62, 0.19], [0.64, 0.04, 0.035], "gridGlow"),
    ],
    decals: [
      decal("decal_fence_crack", "crack", [0.08, 0.5, 0.19], [0, 0, 0.12], [0.56, 0.12], "#100D14", 0.5),
    ],
    materialKeys: ["blackStone", "oldMarble", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createLanternPost = () =>
  baseObject({
    id: "obj_lantern_post",
    kind: "shrine",
    displayName: "Grid Lantern Post",
    category: "prop",
    tags: ["prop", "light", "grid"],
    parts: [
      box("black_base", [0, 0.08, 0], [0.36, 0.16, 0.36], "blackStone"),
      cylinder("thin_post", [0, 0.72, 0], 0.1, 1.28, "blackStone", 7),
      box("lantern_cage", [0, 1.42, 0], [0.34, 0.42, 0.34], "churchGold"),
      box("glow_core", [0, 1.42, 0], [0.22, 0.32, 0.22], "gridGlow"),
      cone("roof_cap", [0, 1.72, 0], 0.46, 0.22, "blackStone", 5),
    ],
    decals: [
      decal("decal_lantern_grid", "grid_glow", [0, 1.42, 0.18], [0, 0, 0], [0.25, 0.34], "#70E8FF", 0.72, true),
    ],
    materialKeys: ["blackStone", "churchGold", "gridGlow"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

const createWell = () =>
  baseObject({
    id: "obj_well",
    kind: "river_altar",
    displayName: "Old Black River Well",
    category: "prop",
    tags: ["prop", "structure", "water"],
    parts: [
      cylinder("stone_ring", [0, 0.36, 0], 0.92, 0.62, "blackStone", 12),
      cylinder("dark_water", [0, 0.72, 0], 0.72, 0.08, "riverWater", 12),
      box("left_post", [-0.44, 0.9, 0], [0.12, 0.86, 0.12], "deadWood"),
      box("right_post", [0.44, 0.9, 0], [0.12, 0.86, 0.12], "deadWood"),
      box("crossbeam", [0, 1.32, 0], [1.08, 0.12, 0.16], "deadWood"),
      box("small_bucket", [0.02, 0.95, 0.08], [0.28, 0.28, 0.24], "churchGold"),
    ],
    decals: [
      decal("decal_well_grid_reflection", "grid_glow", [0, 0.78, 0], [-Math.PI / 2, 0, 0], [0.62, 0.62], "#70E8FF", 0.52, true),
      decal("decal_well_blood", "blood", [0.34, 0.74, 0.2], [-Math.PI / 2, 0, 0.4], [0.24, 0.16], "#8A0006", 0.52),
    ],
    materialKeys: ["blackStone", "riverWater", "deadWood", "churchGold", "gridGlow", "blood"],
    footprint: [[0, 0]],
    collisionProfile: "single",
  });

export const createReplacementObjectLibrary = (): ObjectData[] => [
  createWallBrick(),
  createFloorStone(),
  createFloorDirt(),
  createWallStone(),
  createFloorWood(),
  createWaterTile(),
  createMouthstoneGatePreset(),
  createBleedingWitnessPreset(),
  createTree(),
  createBush(),
  createPew(),
  createPodium(),
  createChest(),
  createBarrel(),
  createTable(),
  createGrassTuft(),
  createDeadTree(),
  createFenceStone(),
  createLanternPost(),
  createWell(),
];
