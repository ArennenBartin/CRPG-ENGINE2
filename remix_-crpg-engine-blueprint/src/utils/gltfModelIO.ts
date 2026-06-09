import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type {
  ObjectData,
  ObjectDecalData,
  ObjectMaterialData,
  ObjectMeshData,
} from "../schema/game";
import {
  createMeshFromParts,
  getMeshBounds,
  getMeshBoundsInfo,
  recomputeMeshNormals,
  snapMeshToTileOrigin,
  type Vec3,
} from "./meshModel";
import {
  DECAL_KIND_PRESETS,
  getObjectMaterialRefs,
  resolveObjectMaterial,
} from "./objectMaterials";

const makeSafeId = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "asset";

const toHexColor = (color: THREE.Color | undefined, fallback = "#A3BE8C") =>
  color ? `#${color.getHexString()}` : fallback;

const makeMaterial = (object: ObjectData, materialRef: string) => {
  const material = resolveObjectMaterial(object, materialRef);
  const threeMaterial = new THREE.MeshStandardMaterial({
    color: material.color,
    emissive: material.emissive,
    emissiveIntensity: material.emissiveIntensity,
    metalness: material.metalness,
    roughness: material.roughness,
    opacity: material.opacity,
    transparent: material.transparent,
    side: THREE.DoubleSide,
  });
  threeMaterial.name = material.name;
  return threeMaterial;
};

const createGeometryForFaces = (
  mesh: ObjectMeshData,
  faces: ObjectMeshData["faces"],
) => {
  const positions: number[] = [];

  faces.forEach((face) => {
    if (face.vertices.length < 3) return;

    for (let i = 1; i < face.vertices.length - 1; i++) {
      [face.vertices[0], face.vertices[i], face.vertices[i + 1]].forEach(
        (vertexId) => {
          const vertex = mesh.vertices[vertexId] || [0, 0, 0];
          positions.push(vertex[0], vertex[1], vertex[2]);
        },
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.computeVertexNormals();
  return geometry;
};

const createDecalExportMesh = (decal: ObjectDecalData) => {
  const preset = DECAL_KIND_PRESETS[decal.kind];
  const material = new THREE.MeshStandardMaterial({
    color: decal.color || preset.color,
    emissive: decal.emissive || preset.emissive ? decal.color || preset.color : "#000000",
    emissiveIntensity: decal.emissive || preset.emissive ? 0.9 : 0,
    transparent: true,
    opacity: Math.max(0.02, Math.min(1, decal.opacity ?? preset.opacity)),
    side: THREE.DoubleSide,
    roughness: 0.62,
  });
  material.name = `decal_${decal.kind}`;

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(
      Math.max(0.01, decal.size?.[0] || 0.5),
      Math.max(0.01, decal.size?.[1] || 0.5),
    ),
    material,
  );
  mesh.name = decal.name || decal.id;
  mesh.position.set(...(decal.position as Vec3));
  mesh.rotation.set(...(decal.rotation as Vec3));
  mesh.userData = {
    crpg_decal: {
      kind: decal.kind,
      opacity: decal.opacity,
      target_face: decal.target_face,
    },
  };
  return mesh;
};

export const createThreeObjectFromObjectData = (object: ObjectData) => {
  const group = new THREE.Group();
  group.name = object.display_name || object.id;
  group.userData = {
    crpg_object_id: object.id,
    crpg_bounds: object.bounds,
    crpg_collision: object.collision,
  };

  const mesh = object.mesh || createMeshFromParts(object);
  const materialRefs = getObjectMaterialRefs({
    ...object,
    mesh,
  }).filter((materialRef) =>
    mesh.faces.some((face) => (face.material || "#A3BE8C") === materialRef),
  );
  const refs = materialRefs.length ? materialRefs : ["#A3BE8C"];

  refs.forEach((materialRef) => {
    const faces = mesh.faces.filter(
      (face) => (face.material || "#A3BE8C") === materialRef,
    );
    if (faces.length === 0) return;

    const geometry = createGeometryForFaces(mesh, faces);
    const threeMesh = new THREE.Mesh(geometry, makeMaterial(object, materialRef));
    threeMesh.name = `${group.name}_${makeSafeId(materialRef)}`;
    group.add(threeMesh);
  });

  (object.decals || []).forEach((decal) => {
    group.add(createDecalExportMesh(decal));
  });

  return group;
};

export const exportObjectAsGltf = (
  object: ObjectData,
  binary: boolean,
): Promise<ArrayBuffer | string> =>
  new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    const scene = createThreeObjectFromObjectData(object);

    exporter.parse(
      scene,
      (result) => {
        scene.traverse((child) => {
          const mesh = child as THREE.Mesh;
          mesh.geometry?.dispose?.();
          const material = mesh.material;
          if (Array.isArray(material)) {
            material.forEach((entry) => entry.dispose());
          } else {
            material?.dispose?.();
          }
        });
        resolve(binary ? (result as ArrayBuffer) : JSON.stringify(result, null, 2));
      },
      (error) => reject(error),
      { binary, onlyVisible: false, trs: false },
    );
  });

const getMaterialData = (
  material: THREE.Material | undefined,
  fallbackIndex: number,
): ObjectMaterialData => {
  const anyMaterial = material as THREE.MeshStandardMaterial | undefined;
  const safeName = material?.name?.trim() || `material_${fallbackIndex + 1}`;
  const id = `mat_${makeSafeId(safeName)}_${fallbackIndex}`;
  const opacity = Number(material?.opacity ?? 1);

  return {
    id,
    name: safeName,
    color: toHexColor(anyMaterial?.color),
    emissive: toHexColor(anyMaterial?.emissive, "#000000"),
    emissive_intensity: Number(anyMaterial?.emissiveIntensity || 0),
    opacity,
    transparent: Boolean(material?.transparent) || opacity < 1,
    roughness: Number(anyMaterial?.roughness ?? 0.7),
    metalness: Number(anyMaterial?.metalness ?? 0.02),
  };
};

const getGroupMaterialIndex = (
  groups: THREE.BufferGeometry["groups"],
  start: number,
) => {
  const group = groups.find(
    (candidate) =>
      start >= candidate.start && start < candidate.start + candidate.count,
  );
  return group?.materialIndex || 0;
};

const addGeometryToMesh = (
  engineMesh: ObjectMeshData,
  materialSlots: Set<string>,
  materialSettings: Map<string, ObjectMaterialData>,
  materialCache: Map<string, ObjectMaterialData>,
  source: THREE.Mesh,
) => {
  const geometry = source.geometry;
  const position = geometry.getAttribute("position");
  if (!position) return;

  const sourceMaterials = Array.isArray(source.material)
    ? source.material
    : [source.material];
  const groups = geometry.groups.length
    ? geometry.groups
    : [
        {
          start: 0,
          count: geometry.index ? geometry.index.count : position.count,
          materialIndex: 0,
        },
      ];
  const matrix = source.matrixWorld.clone();
  const vertexKeyMap = new Map<string, number>();

  const getVertexId = (positionIndex: number) => {
    const point = new THREE.Vector3(
      position.getX(positionIndex),
      position.getY(positionIndex),
      position.getZ(positionIndex),
    ).applyMatrix4(matrix);
    const key = `${point.x.toFixed(5)}_${point.y.toFixed(5)}_${point.z.toFixed(5)}`;
    const existing = vertexKeyMap.get(key);
    if (existing !== undefined) return existing;

    engineMesh.vertices.push([point.x, point.y, point.z]);
    const nextId = engineMesh.vertices.length - 1;
    vertexKeyMap.set(key, nextId);
    return nextId;
  };

  groups.forEach((group) => {
    const sourceMaterial = sourceMaterials[group.materialIndex || 0] || sourceMaterials[0];
    const materialCacheKey =
      sourceMaterial?.uuid || `${source.uuid}_${group.materialIndex || 0}`;
    let materialData = materialCache.get(materialCacheKey);

    if (!materialData) {
      materialData = getMaterialData(sourceMaterial, materialCache.size);
      materialCache.set(materialCacheKey, materialData);
    }

    materialSettings.set(materialData.id, materialData);
    materialSlots.add(materialData.id);

    for (let i = group.start; i < group.start + group.count - 2; i += 3) {
      const ids = [0, 1, 2].map((offset) => {
        const cursor = i + offset;
        const positionIndex = geometry.index
          ? geometry.index.getX(cursor)
          : cursor;
        return getVertexId(positionIndex);
      });

      engineMesh.faces.push({
        name: `${source.name || "gltf_mesh"}_tri_${engineMesh.faces.length}`,
        vertices: ids,
        material: materialData.id,
        group: source.name || "gltf_mesh",
      });
    }
  });
};

const makeRectFootprint = (width: number, depth: number) => {
  const safeWidth = Math.max(1, Math.min(12, Math.ceil(width)));
  const safeDepth = Math.max(1, Math.min(12, Math.ceil(depth)));
  const minX = -Math.floor(safeWidth / 2);
  const minZ = -Math.floor(safeDepth / 2);
  const footprint: [number, number][] = [];

  for (let x = minX; x < minX + safeWidth; x++) {
    for (let z = minZ; z < minZ + safeDepth; z++) {
      footprint.push([x, z]);
    }
  }

  return footprint;
};

export const importObjectFromGltfFile = async (file: File): Promise<ObjectData> => {
  const loader = new GLTFLoader();
  const isGltfJson = file.name.toLowerCase().endsWith(".gltf");
  const source = isGltfJson ? await file.text() : await file.arrayBuffer();
  const gltf = await new Promise<Awaited<ReturnType<GLTFLoader["parseAsync"]>>>(
    (resolve, reject) => {
      loader.parse(source, "", resolve, reject);
    },
  );

  const engineMesh: ObjectMeshData = {
    vertices: [],
    faces: [],
    material_slots: [],
    groups: [],
  };
  const materialSlots = new Set<string>();
  const materialSettings = new Map<string, ObjectMaterialData>();
  const materialCache = new Map<string, ObjectMaterialData>();
  const groups = new Set<string>();

  gltf.scene.updateWorldMatrix(true, true);
  gltf.scene.traverse((child) => {
    const source = child as THREE.Mesh;
    if (!source.isMesh || !source.geometry) return;

    groups.add(source.name || "gltf_mesh");
    addGeometryToMesh(
      engineMesh,
      materialSlots,
      materialSettings,
      materialCache,
      source,
    );
  });

  const normalizedMesh = snapMeshToTileOrigin(
    recomputeMeshNormals({
      ...engineMesh,
      material_slots: Array.from(materialSlots),
      groups: Array.from(groups),
    }),
  );
  const boundsInfo = getMeshBoundsInfo(normalizedMesh);
  const footprint = makeRectFootprint(boundsInfo.size[0], boundsInfo.size[2]);
  const baseName = file.name.replace(/\.(glb|gltf)$/i, "") || "Imported GLB";

  return {
    id: `obj_${makeSafeId(baseName)}_${Date.now()}`,
    display_name: baseName,
    category: "props",
    tags: ["imported", isGltfJson ? "gltf" : "glb"],
    origin: "center_floor",
    bounds: getMeshBounds(normalizedMesh),
    materials: Array.from(materialSlots),
    material_settings: Array.from(materialSettings.values()),
    model_kind: "mesh",
    parts: [],
    mesh: normalizedMesh,
    decals: [],
    reference_images: [],
    collision: {
      profile: footprint.length > 1 ? "custom_footprint" : "single",
      footprint,
    },
  };
};
