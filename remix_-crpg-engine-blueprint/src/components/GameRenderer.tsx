import React, { useMemo, useEffect, useState, useRef, memo } from "react";
import { MapData } from "../schema/game";
import { Billboard } from "@react-three/drei";
import * as THREE from "three";
import { useEngineStore } from "../store/engineStore";
import { usePlayStore } from "../store/playStore";
import { useFrame } from "@react-three/fiber";
import { ObjectModelRenderer } from "./ObjectRenderers";
import { getObjectVerticalExtents } from "../utils/meshModel";

function useSpriteTexture(spriteId: string | undefined, gamePackage: any) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!spriteId) {
      setTexture(null);
      return;
    }
    const sprite = gamePackage.sprite_library.find(
      (s: any) => s.id === spriteId,
    );
    if (!sprite || !sprite.pixels || sprite.pixels.length === 0) {
      setTexture(null);
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = sprite.width || 16;
    canvas.height = sprite.height || 16;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;

    // Fill pixels
    const pixels = sprite.pixels || [];
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const color = pixels[y * canvas.width + x];
        if (color && color !== "transparent") {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    setTexture(tex);

    return () => {
      tex.dispose();
    };
  }, [spriteId, gamePackage.sprite_library]);

  return texture;
}

interface GameRendererProps {
  map: MapData;
  playerPos?: [number, number];
  playerFacing?: [number, number];
  playerSpriteId?: string;
  onCellClick?: (x: number, z: number) => void;
  onCellHover?: (x: number, z: number) => void;
  onPointerOut?: () => void;
  targetPattern?: { x: number; z: number }[];
  hoveredCell?: [number, number] | null;
  editLayerY?: number;
  entityStates?: Record<string, any>;
}

const EntityNode = memo(function EntityNode({
  placement,
  entityDef,
  yOffset,
  gamePackage,
  hp,
  maxHp,
}: {
  placement: any;
  entityDef: any;
  yOffset: number;
  gamePackage: any;
  hp?: number;
  maxHp?: number;
}) {
  const texture = useSpriteTexture(entityDef.sprite_id, gamePackage);

  const showHp =
    hp !== undefined && maxHp !== undefined && hp < maxHp && !entityDef.is_npc;
  const hpPercent = showHp ? Math.max(0, hp! / maxHp!) : 1;

  return (
    <group position={[placement.cell[0], yOffset, placement.cell[1]]}>
      {texture ? (
        <Billboard position={[0, 0.5, 0]}>
          <mesh>
            <planeGeometry args={[1, 1]} />
            <meshStandardMaterial map={texture} transparent alphaTest={0.5} />
          </mesh>
        </Billboard>
      ) : (
        <>
          <mesh position={[0, 0.4, 0]}>
            <boxGeometry args={[0.6, 0.8, 0.6]} />
            <meshStandardMaterial
              color={entityDef.is_npc ? "#A3BE8C" : "#BF616A"}
            />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshBasicMaterial
              color={entityDef.is_npc ? "#A3BE8C" : "#BF616A"}
            />
          </mesh>
        </>
      )}

      {/* Health Bar */}
      {showHp && (
        <Billboard position={[0, 1.0, 0]}>
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[0.6, 0.08]} />
            <meshBasicMaterial color="#1a1a1a" />
          </mesh>
          <mesh position={[-0.3 * (1 - hpPercent), 0, 0]}>
            <planeGeometry args={[0.6 * hpPercent, 0.08]} />
            <meshBasicMaterial color="#ef4444" />
          </mesh>
        </Billboard>
      )}
    </group>
  );
});

const _playerVec = new THREE.Vector3();
const _vec3 = new THREE.Vector3();

export const playerStateRef = { px: 0, py: 0, pz: 0 };

const SmartCellRenderer = memo(function SmartCellRenderer({
  cell,
  materials,
  tileObjDef,
  isTargeted,
  isHovered,
  onCellClick,
  onCellHover,
}: any) {
  const isWalkable = cell.walkable;
  const h = cell.visual_height * 0.5;
  const cy = cell.y || 0;
  const topY = cy + (h > 0 ? h : 0.5);
  const canObscure = topY > 0.6; // Will it ever be above player + 0.5?

  const groupRef = useRef<THREE.Group>(null);

  const walkMat = useMemo(
    () => (canObscure ? materials.walkable.clone() : materials.walkable),
    [materials.walkable, canObscure],
  );
  const blockMat = useMemo(
    () => (canObscure ? materials.blocked.clone() : materials.blocked),
    [materials.blocked, canObscure],
  );

  useFrame(({ camera }) => {
    if (!groupRef.current || !canObscure) return;

    _playerVec.set(playerStateRef.px, playerStateRef.py, playerStateRef.pz);

    let targetOpacity = 1.0;

    // Check if cell is above player and might block view
    if (topY > playerStateRef.py + 0.5) {
      const px = _playerVec.x;
      const pz = _playerVec.z;
      const cx = camera.position.x;
      const cz = camera.position.z;

      const pcX = cx - px;
      const pcZ = cz - pz;
      const pcLenSq = pcX * pcX + pcZ * pcZ;

      let distSq = 0;

      if (pcLenSq < 0.001) {
        // Camera is right above player
        const dx = cell.x - px;
        const dz = cell.z - pz;
        distSq = dx * dx + dz * dz;
      } else {
        // Line segment distance
        const vX = cell.x - px;
        const vZ = cell.z - pz;
        let t = (vX * pcX + vZ * pcZ) / pcLenSq;
        t = Math.max(0, Math.min(1, t)); // Clamp to segment

        const closestX = px + t * pcX;
        const closestZ = pz + t * pcZ;
        const dx = cell.x - closestX;
        const dz = cell.z - closestZ;
        distSq = dx * dx + dz * dz;
      }

      // Also add a small bubble around player to clear roof properly
      const pDx = cell.x - px;
      const pDz = cell.z - pz;
      const playerDistSq = pDx * pDx + pDz * pDz;

      // If cell is close to the View Ray OR close to the player
      if (distSq < 20 || playerDistSq < 20) {
        targetOpacity = 0.1;
      }
    }

    const newTransparent = targetOpacity < 1.0;
    if (walkMat.transparent !== newTransparent) {
      walkMat.transparent = newTransparent;
      walkMat.needsUpdate = true;
    }
    if (blockMat.transparent !== newTransparent) {
      blockMat.transparent = newTransparent;
      blockMat.needsUpdate = true;
    }

    const lerpFactor = 0.1;
    walkMat.opacity += (targetOpacity - walkMat.opacity) * lerpFactor;
    blockMat.opacity += (targetOpacity - blockMat.opacity) * lerpFactor;

    // Quick traverse to set opacity for custom shapes
    if (groupRef.current) {
      groupRef.current.traverse((child: any) => {
        if (
          child.isMesh &&
          child.material !== materials.targetHighlight &&
          child.material !== materials.gridLine &&
          child.material !== walkMat &&
          child.material !== blockMat
        ) {
          if (child.material.transparent !== newTransparent) {
            child.material.transparent = newTransparent;
            child.material.needsUpdate = true;
          }
          child.material.opacity = walkMat.opacity;
        }
      });
    }
  });

  return (
    <group
      ref={groupRef}
      position={[cell.x, cell.y || 0, cell.z]}
      onClick={(e) => {
        if (onCellClick) {
          e.stopPropagation();
          onCellClick(cell.x, cell.z);
        }
      }}
      onPointerOver={(e) => {
        if (onCellHover) {
          e.stopPropagation();
          onCellHover(cell.x, cell.z);
        }
      }}
    >
      {tileObjDef ? (
        <group position={[0, 0, 0]}>
          <ObjectModelRenderer object={tileObjDef} />
        </group>
      ) : h > 0 ? (
        <mesh
          material={isWalkable ? walkMat : blockMat}
          position={[0, h / 2, 0]}
        >
          <boxGeometry args={[1, h, 1]} />
        </mesh>
      ) : (
        <mesh
          material={isWalkable ? walkMat : blockMat}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      )}

      {(isTargeted || isHovered) && (
        <mesh position={[0, h + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={materials.targetHighlight} attach="material" />
        </mesh>
      )}

      {/* Outline/grid style stroke */}
      <lineSegments position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <edgesGeometry args={[new THREE.PlaneGeometry(1, 1)]} />
        <primitive object={materials.gridLine} attach="material" />
      </lineSegments>
    </group>
  );
});

const getHighestCell = (map: MapData, x: number, z: number) => {
  const matches = map.cells.filter((c) => c.x === x && c.z === z && c.walkable);
  if (matches.length === 0) return null;
  return matches.reduce((prev, curr) =>
    (curr.y || 0) + curr.visual_height * 0.5 >
    (prev.y || 0) + prev.visual_height * 0.5
      ? curr
      : prev,
  );
};

export const GameRenderer = memo(function GameRenderer({
  map,
  playerPos,
  playerFacing = [0, -1],
  playerSpriteId,
  onCellClick,
  onCellHover,
  onPointerOut,
  targetPattern,
  hoveredCell,
  editLayerY,
  entityStates,
}: GameRendererProps) {
  const { gamePackage } = useEngineStore();

  const playerCell = getHighestCell(map, playerPos[0], playerPos[1]);
  const playerWorldY = playerCell
    ? (playerCell.visual_height || 0) * 0.5 + (playerCell.y || 0)
    : 0;

  useEffect(() => {
    playerStateRef.px = playerPos[0];
    playerStateRef.py = playerWorldY;
    playerStateRef.pz = playerPos[1];
  }, [playerPos, playerWorldY]);

  const staticElements = useMemo(() => {
    return (
      <group>
        {map.custom_object_placements?.map((placement, i) => {
          const objDef = gamePackage.object_library.find(
            (o) => o.id === placement.object_id,
          );
          if (!objDef) return null;

          const cell = getHighestCell(
            map,
            placement.cell[0],
            placement.cell[1],
          );
          let baseHeight = cell ? cell.y || 0 : 0;
          let surfaceOffset = 0;

          if (cell?.object_id) {
            const tileDef = gamePackage.object_library.find(
              (o) => o.id === cell.object_id,
            );
            if (tileDef) {
              surfaceOffset = getObjectVerticalExtents(tileDef).maxY;
            }
          } else if (cell && (cell.visual_height || 0) > 0) {
            baseHeight += (cell.visual_height || 0) * 0.5;
          }

          const objectExtents = getObjectVerticalExtents(objDef);
          const minY = objectExtents.minY;
          const yOffset = baseHeight + surfaceOffset - minY + 0.01;
          const maxY = objectExtents.maxY;

          const facing = placement.facing || [0, 1];
          const rotY = Math.atan2(facing[0], facing[1]);

          return (
            <group
              key={`cobj_${i}`}
              position={[placement.cell[0], yOffset, placement.cell[1]]}
              rotation={[0, rotY, 0]}
            >
              <ObjectModelRenderer object={objDef} />

              {placement.dialogue_id && (
                <mesh position={[0, maxY + 0.3, 0]}>
                  <sphereGeometry args={[0.15, 8, 8]} />
                  <meshBasicMaterial color="#EBCB8B" />
                </mesh>
              )}
            </group>
          );
        })}

        {map.triggers?.map((trigger, i) => {
          if (!trigger.cell) return null;
          const cell = getHighestCell(map, trigger.cell[0], trigger.cell[1]);
          let baseHeight = cell ? cell.y || 0 : 0;
          let surfaceOffset = 0.05;

          if (cell?.object_id) {
            const tileDef = gamePackage.object_library.find(
              (o) => o.id === cell.object_id,
            );
            if (tileDef) {
              surfaceOffset = Math.max(
                surfaceOffset,
                getObjectVerticalExtents(tileDef).maxY,
              );
            }
          } else if (cell && (cell.visual_height || 0) > 0) {
            baseHeight += (cell.visual_height || 0) * 0.5;
          }

          const yOffset = baseHeight + surfaceOffset;

          return (
            <mesh
              key={`trigger_${i}`}
              position={[trigger.cell[0], yOffset, trigger.cell[1]]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[0.6, 0.6]} />
              <meshStandardMaterial
                color={trigger.type === "step" ? "#EBCB8B" : "#B48EAD"}
                opacity={0.5}
                transparent
              />
            </mesh>
          );
        })}
      </group>
    );
  }, [map, gamePackage]);

  const playerSpriteTex = useSpriteTexture(
    playerSpriteId || gamePackage.settings?.player_sprite_id,
    gamePackage,
  );

  // Memoize materials so we don't recreate them every frame
  const materials = useMemo(
    () => ({
      walkable: new THREE.MeshStandardMaterial({
        color: "#2E3440",
        roughness: 0.8,
      }),
      blocked: new THREE.MeshStandardMaterial({
        color: "#3B4252",
        roughness: 0.9,
      }),
      player: new THREE.MeshStandardMaterial({
        color: "#88C0D0",
        emissive: "#88C0D0",
        emissiveIntensity: 0.2,
      }),
      gridLine: new THREE.LineBasicMaterial({
        color: "#434C5E",
        opacity: 0.5,
        transparent: true,
      }),
      targetHighlight: new THREE.MeshBasicMaterial({
        color: "#D08770",
        opacity: 0.6,
        transparent: true,
      }),
    }),
    [],
  );

  return (
    <group onPointerOut={onPointerOut}>
      {/* Invisible interaction plane for editor */}
      {editLayerY !== undefined && (
        <mesh
          position={[0, editLayerY, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => {
            if (onCellClick) {
              e.stopPropagation();
              const x = Math.round(e.point.x);
              const z = Math.round(e.point.z);
              onCellClick(x, z);
            }
          }}
          onPointerMove={(e) => {
            if (onCellHover) {
              e.stopPropagation();
              const x = Math.round(e.point.x);
              const z = Math.round(e.point.z);
              onCellHover(x, z);
            }
          }}
        >
          <planeGeometry args={[map.width, map.height]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* Render Cells */}
      {map.cells.map((cell) => {
        const tileObjDef = cell.object_id
          ? gamePackage.object_library.find((o) => o.id === cell.object_id)
          : null;

        const isTargeted = targetPattern?.some(
          (p) => p.x === cell.x && p.z === cell.z,
        );
        const isHovered =
          hoveredCell?.[0] === cell.x && hoveredCell?.[1] === cell.z;

        return (
          <SmartCellRenderer
            key={`${cell.x}_${cell.y || 0}_${cell.z}`}
            cell={cell}
            materials={materials}
            tileObjDef={tileObjDef}
            isTargeted={isTargeted}
            isHovered={isHovered}
            onCellClick={onCellClick}
            onCellHover={onCellHover}
          />
        );
      })}

      {staticElements}

      {/* Render Entities */}
      {map.entity_placements?.map((placement, i) => {
        // Skip dead enemies in play mode and get their current cell
        const key = `ent_${placement.entity_id}_${i}`;
        const entityState = entityStates?.[key];

        if (entityState?.dead) return null;

        const currentCellCoord = entityState?.cell || placement.cell;

        const entityDef = gamePackage.entities.find(
          (e) => e.id === placement.entity_id,
        );
        if (!entityDef) return null;

        const cell = getHighestCell(
          map,
          currentCellCoord[0],
          currentCellCoord[1],
        );
        let baseHeight = cell ? cell.y || 0 : 0;
        let surfaceOffset = 0.05;

        if (cell?.object_id) {
          const tileDef = gamePackage.object_library.find(
            (o) => o.id === cell.object_id,
          );
          if (tileDef) {
            surfaceOffset = Math.max(
              surfaceOffset,
              getObjectVerticalExtents(tileDef).maxY,
            );
          }
        } else if (cell && (cell.visual_height || 0) > 0) {
          baseHeight += (cell.visual_height || 0) * 0.5;
        }

        const yOffset = baseHeight + surfaceOffset;

        return (
          <EntityNode
            key={`entity_${placement.entity_id}_${i}`}
            placement={{ ...placement, cell: currentCellCoord }}
            entityDef={entityDef}
            yOffset={yOffset}
            gamePackage={gamePackage}
            hp={entityState?.hp ?? entityDef.max_hp}
            maxHp={entityDef.max_hp}
          />
        );
      })}

      {/* Render Player Marker */}
      {playerPos &&
        (() => {
          const playerCell = getHighestCell(map, playerPos[0], playerPos[1]);
          let baseHeight = playerCell
            ? (playerCell.visual_height || 0) * 0.5 + (playerCell.y || 0)
            : 0;
          let surfaceOffset = 0.05; // default surface height

          if (playerCell?.object_id) {
            const tileDef = gamePackage.object_library.find(
              (o) => o.id === playerCell.object_id,
            );
            if (tileDef) {
              surfaceOffset = getObjectVerticalExtents(tileDef).maxY;
            }
          }

          const pY = baseHeight + surfaceOffset;
          return (
            <group position={[playerPos[0], pY, playerPos[1]]}>
              {playerSpriteTex ? (
                <Billboard
                  follow={true}
                  lockX={false}
                  lockY={false}
                  lockZ={false}
                >
                  <mesh position={[0, 0.5, 0]}>
                    <planeGeometry args={[1, 1]} />
                    <meshStandardMaterial
                      map={playerSpriteTex}
                      transparent={true}
                      alphaTest={0.1}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </Billboard>
              ) : (
                <mesh
                  position={[0, 0.4, 0]}
                  material={materials.player}
                  rotation={[
                    0,
                    Math.atan2(playerFacing[0], playerFacing[1]),
                    0,
                  ]}
                >
                  <cylinderGeometry args={[0, 0.3, 0.8, 4]} />
                </mesh>
              )}
              <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.3, 0.4, 16]} />
                <meshBasicMaterial color="#88C0D0" />
              </mesh>
            </group>
          );
        })()}
    </group>
  );
});
