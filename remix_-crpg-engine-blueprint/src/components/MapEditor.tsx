import React, { useState, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEngineStore } from "../store/engineStore";
import { usePlayStore } from "../store/playStore";
import { GameRenderer } from "./GameRenderer";
import { MapData, CellData } from "../schema/game";
import {
  placementBlocksCell,
  placementOccupiesCell,
} from "../utils/objectFootprint";
import {
  Plus,
  Play,
  MousePointer,
  Mountain,
  ArrowDownToLine,
  Move,
  CheckCircle,
  GripHorizontal,
  MessageSquare,
  Box,
  Swords,
  Sparkles,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import { AIGenerationModal } from "./AIGenerationModal";

export function MapEditor() {
  const {
    gamePackage,
    addMap,
    updateMap,
    setMode,
    selectedMapId,
    setSelectedMapId,
  } = useEngineStore();
  const { resetRun } = usePlayStore();

  const [activeMapId, setActiveMapId] = useState<string | null>(
    selectedMapId || gamePackage.maps[0]?.id || null,
  );
  const [activeMap, setActiveMap] = useState<MapData | null>(null);

  useEffect(() => {
    setActiveMap(gamePackage.maps.find((m) => m.id === activeMapId) || null);
  }, [gamePackage.maps, activeMapId]);

  // Sync to global selection
  useEffect(() => {
    if (activeMapId && activeMapId !== selectedMapId) {
      setSelectedMapId(activeMapId);
    }
  }, [activeMapId, selectedMapId, setSelectedMapId]);

  type EditTool =
    | "walkable"
    | "blocked"
    | "height_up"
    | "height_down"
    | "spawn"
    | "object"
    | "tile"
    | "interact"
    | "enemy"
    | "trigger";
  const [currentTool, setCurrentTool] = useState<EditTool>("walkable");
  const [placementObjectId, setPlacementObjectId] = useState<string | null>(
    gamePackage.object_library[0]?.id || null,
  );
  const [assignDialogueId, setAssignDialogueId] = useState<string | null>(
    gamePackage.dialogue[0]?.id || null,
  );
  const [placementEntityId, setPlacementEntityId] = useState<string | null>(
    gamePackage.entities[0]?.id || null,
  );
  const [triggerCutsceneId, setTriggerCutsceneId] = useState<string | null>(
    gamePackage.cutscenes[0]?.id || null,
  );
  const [triggerType, setTriggerType] = useState<
    "step" | "interact" | "on_load" | "switch_change"
  >("step");
  const [showAIModal, setShowAIModal] = useState(false);
  const [editLayerY, setEditLayerY] = useState(0);

  useEffect(() => {
    if (
      gamePackage.entities.length > 0 &&
      !gamePackage.entities.find((e) => e.id === placementEntityId)
    ) {
      setPlacementEntityId(gamePackage.entities[0].id);
    }
  }, [gamePackage.entities, placementEntityId]);

  useEffect(() => {
    if (currentTool === "object" || currentTool === "tile") {
      const filteredOptions = gamePackage.object_library.filter((o) => {
        if (currentTool === "tile") return o.tags?.includes("tile");
        return !o.tags?.includes("tile");
      });
      // if current placement object isn't in the filtered list, pick the first
      if (!filteredOptions.find((o) => o.id === placementObjectId)) {
        setPlacementObjectId(filteredOptions[0]?.id || null);
      }
    }
  }, [currentTool, gamePackage.object_library, placementObjectId]);

  useEffect(() => {
    if (
      gamePackage.dialogue.length > 0 &&
      !gamePackage.dialogue.find((d) => d.id === assignDialogueId)
    ) {
      setAssignDialogueId(gamePackage.dialogue[0].id);
    }
  }, [gamePackage.dialogue, assignDialogueId]);

  const handleCreateMap = () => {
    const id = `map_${Date.now()}`;
    const newMap: MapData = {
      id,
      display_name: "New Map",
      width: 10,
      height: 10,
      spawns: [],
      cells: [],
      props: [],
      custom_object_placements: [],
      entity_placements: [],
      triggers: [],
      exits: [],
    };

    // fill cells
    for (let x = -4; x <= 4; x++) {
      for (let z = -4; z <= 4; z++) {
        newMap.cells.push({
          x,
          y: 0,
          z,
          active: true,
          walkable: true,
          blocks_los: false,
          height: 0,
          visual_height: 0,
          terrain: "default",
          surface_tag: "none",
        });
      }
    }
    // Default spawn
    newMap.spawns.push({ id: "start", cell: [0, 0], facing: [0, 1] });

    addMap(newMap);
    setActiveMapId(id);
  };

  const handleResizeMap = (newWidth: number, newHeight: number) => {
    if (!activeMap) return;
    const cw = Math.max(1, newWidth);
    const ch = Math.max(1, newHeight);

    const newCells = [...activeMap.cells];
    const minX = -Math.floor(cw / 2);
    const maxX = Math.floor((cw - 1) / 2);
    const minZ = -Math.floor(ch / 2);
    const maxZ = Math.floor((ch - 1) / 2);

    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        if (
          !newCells.find((c) => c.x === x && c.z === z && c.y === editLayerY)
        ) {
          newCells.push({
            x,
            y: editLayerY,
            z,
            active: true,
            walkable: true,
            blocks_los: false,
            height: 0,
            visual_height: 0,
            terrain: "default",
            surface_tag: "none",
          });
        }
      }
    }

    updateMap(activeMap.id, { width: cw, height: ch, cells: newCells });
  };

  const handleCellClick = (x: number, z: number) => {
    if (!activeMap) return;

    const newCells = [...activeMap.cells];
    const idx = newCells.findIndex(
      (c) => c.x === x && c.z === z && c.y === editLayerY,
    );

    let cell: CellData;
    if (idx === -1) {
      if (
        currentTool === "blocked" ||
        currentTool === "interact" ||
        currentTool === "enemy" ||
        currentTool === "trigger"
      ) {
        // for objects and entities, we can just let it create a floor if none exists at this layer
      }
      cell = {
        x,
        y: editLayerY,
        z,
        active: true,
        walkable: true,
        blocks_los: false,
        height: 0,
        visual_height: 0,
        terrain: "default",
        surface_tag: "none",
      };
      newCells.push(cell);
    } else {
      cell = { ...newCells[idx] };
      newCells[idx] = cell;
    }

    let spawns = [...activeMap.spawns];

    switch (currentTool) {
      case "walkable":
        cell.walkable = true;
        cell.blocks_los = false;
        cell.visual_height = 0;
        break;
      case "blocked":
        cell.walkable = false;
        cell.blocks_los = true;
        cell.visual_height = 2; // quick visual block
        break;
      case "height_up":
        cell.visual_height += 1;
        break;
      case "height_down":
        cell.visual_height = Math.max(0, cell.visual_height - 1);
        break;
      case "spawn":
        spawns = [{ id: "start", cell: [x, z], facing: [0, 1] }]; // only support one for now
        break;
      case "tile":
        if (placementObjectId) {
          if (cell.object_id === placementObjectId) {
            cell.object_id = undefined;
          } else {
            cell.object_id = placementObjectId;
          }
        }
        break;
      case "object":
        if (placementObjectId) {
          const newPlacements = [...activeMap.custom_object_placements];
          const objectLibrary = gamePackage.object_library;
          const existingIdx = newPlacements.findIndex(
            (p) =>
              placementOccupiesCell(
                p,
                objectLibrary.find((o) => o.id === p.object_id),
                x,
                z,
              ),
          );
          if (existingIdx !== -1) {
            newPlacements.splice(existingIdx, 1); // toggle: remove if already exists
          } else {
            newPlacements.push({
              object_id: placementObjectId,
              cell: [x, z],
              facing: [0, 1],
            });
          }
          updateMap(activeMap.id, { custom_object_placements: newPlacements });
        }
        return; // We handled it, don't just update raw map cells
      case "enemy":
        if (placementEntityId) {
          const newEntities = [...(activeMap.entity_placements || [])];
          const existingIdx = newEntities.findIndex(
            (e) => e.cell[0] === x && e.cell[1] === z,
          );
          if (existingIdx !== -1) {
            newEntities.splice(existingIdx, 1);
          } else {
            newEntities.push({ entity_id: placementEntityId, cell: [x, z] });
          }
          updateMap(activeMap.id, { entity_placements: newEntities });
        }
        return;
      case "trigger":
        if (triggerCutsceneId && triggerType !== "on_load") {
          const newTriggers = [...(activeMap.triggers || [])];
          const existingIdx = newTriggers.findIndex(
            (t) =>
              t.cell?.[0] === x && t.cell?.[1] === z && t.type === triggerType,
          );
          if (existingIdx !== -1) {
            newTriggers.splice(existingIdx, 1);
          } else {
            newTriggers.push({
              id: `trig_${Date.now()}`,
              cell: [x, z],
              type: triggerType,
              cutscene_id: triggerCutsceneId,
              conditions: [],
              once: true,
            });
          }
          updateMap(activeMap.id, { triggers: newTriggers });
        }
        return;
      case "interact":
        if (assignDialogueId) {
          const newPlacements = [...activeMap.custom_object_placements];
          const objectLibrary = gamePackage.object_library;
          const existingIdx = newPlacements.findIndex(
            (p) =>
              placementOccupiesCell(
                p,
                objectLibrary.find((o) => o.id === p.object_id),
                x,
                z,
              ),
          );
          if (existingIdx !== -1) {
            // Toggle dialogue assignment
            if (newPlacements[existingIdx].dialogue_id === assignDialogueId) {
              newPlacements[existingIdx] = {
                ...newPlacements[existingIdx],
                dialogue_id: undefined,
              };
            } else {
              newPlacements[existingIdx] = {
                ...newPlacements[existingIdx],
                dialogue_id: assignDialogueId,
              };
            }
            updateMap(activeMap.id, {
              custom_object_placements: newPlacements,
            });
          } else {
            // Inform user they must click an Object
            alert(
              "You can only assign dialogue to an object placed with the Object tool.",
            );
          }
        }
        return;
    }

    updateMap(activeMap.id, { cells: newCells, spawns });
  };

  const handleTestPlay = () => {
    if (!activeMap) return;
    resetRun();
    setMode("play");
  };

  const handleValidateReachability = () => {
    if (!activeMap) return;
    if (activeMap.spawns.length === 0) {
      alert("Validation Failed: No spawn point set.");
      return;
    }

    const { cell } = activeMap.spawns[0];

    const visited = new Set<string>();
    const queue: [number, number][] = [[cell[0], cell[1]]];

    const isWalkable = (x: number, z: number) => {
      const c = activeMap.cells.find((c) => c.x === x && c.z === z);
      if (!c || !c.walkable) return false;

      if (c.object_id) {
        const cellObjDef = gamePackage.object_library.find(
          (o) => o.id === c.object_id,
        );
        if (cellObjDef && cellObjDef.collision?.profile !== "none") {
          return false;
        }
      }

      return !activeMap.custom_object_placements.some((placement) =>
        placementBlocksCell(
          placement,
          gamePackage.object_library.find((o) => o.id === placement.object_id),
          x,
          z,
        ),
      );
    };

    while (queue.length > 0) {
      const [cx, cz] = queue.shift()!;
      const key = `${cx}_${cz}`;

      if (!visited.has(key)) {
        visited.add(key);

        const neighbors = [
          [cx + 1, cz],
          [cx - 1, cz],
          [cx, cz + 1],
          [cx, cz - 1],
        ];
        for (const [nx, nz] of neighbors) {
          if (isWalkable(nx, nz) && !visited.has(`${nx}_${nz}`)) {
            queue.push([nx, nz]);
          }
        }
      }
    }

    const walkableCells = activeMap.cells.filter((c) => c.walkable);
    const unreachableCells = walkableCells.filter(
      (c) => !visited.has(`${c.x}_${c.z}`),
    );

    if (unreachableCells.length > 0) {
      alert(
        `Validation Failed: ${unreachableCells.length} walkable cells are unreachable from spawn.`,
      );
    } else {
      alert("Validation Passed: All walkable cells are reachable!");
    }
  };

  if (!activeMap) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="bg-neutral-800 p-6 rounded-full inline-block mb-2">
          <Mountain className="w-8 h-8 text-neutral-400" />
        </div>
        <div>
          <h2 className="text-xl font-medium">No Map Selected</h2>
          <p className="text-neutral-400 text-sm mt-1">
            Create a new map to start building your world.
          </p>
        </div>
        <button
          onClick={handleCreateMap}
          className="bg-neutral-100 hover:bg-white text-neutral-900 font-medium px-6 py-2.5 rounded-lg flex items-center gap-2 mt-4 transition-transform active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Create First Map
        </button>
      </div>
    );
  }

  const tools: { id: EditTool; label: string; icon: React.ReactNode }[] = [
    {
      id: "walkable",
      label: "Walkable",
      icon: <MousePointer className="w-4 h-4" />,
    },
    { id: "blocked", label: "Wall", icon: <Box className="w-4 h-4" /> },
    { id: "height_up", label: "Raise", icon: <Mountain className="w-4 h-4" /> },
    {
      id: "height_down",
      label: "Lower",
      icon: <ArrowDownToLine className="w-4 h-4" />,
    },
    { id: "spawn", label: "Spawn", icon: <Move className="w-4 h-4" /> },
    { id: "tile", label: "Tile", icon: <GripHorizontal className="w-4 h-4" /> },
    { id: "object", label: "Object", icon: <Plus className="w-4 h-4" /> },
    {
      id: "interact",
      label: "Interact",
      icon: <MessageSquare className="w-4 h-4" />,
    },
    { id: "enemy", label: "Entity", icon: <Swords className="w-4 h-4" /> },
    { id: "trigger", label: "Trigger", icon: <Box className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col h-full bg-neutral-950 relative">
      {/* Editor Header */}
      <div className="h-14 bg-neutral-900/90 backdrop-blur-sm border-b border-neutral-800 flex items-center justify-between px-4 z-10">
        <div className="flex items-center gap-4">
          <select
            className="bg-neutral-800 border border-neutral-700 text-sm rounded-md px-2 py-1 max-w-[150px] outline-none"
            value={activeMapId || ""}
            onChange={(e) => setActiveMapId(e.target.value)}
          >
            {gamePackage.maps.map((m) => (
              <option key={m.id} value={m.id}>
                {m.display_name || m.id}
              </option>
            ))}
          </select>
          {activeMap && (
            <div className="hidden md:flex items-center gap-2 text-sm">
              <label className="text-neutral-400">W:</label>
              <input
                type="number"
                className="w-16 bg-neutral-800 border border-neutral-700 rounded px-1 min-h-[28px]"
                value={activeMap.width || 10}
                onChange={(e) =>
                  handleResizeMap(
                    parseInt(e.target.value) || 1,
                    activeMap.height || 10,
                  )
                }
              />
              <label className="text-neutral-400 ml-2">H:</label>
              <input
                type="number"
                className="w-16 bg-neutral-800 border border-neutral-700 rounded px-1 min-h-[28px]"
                value={activeMap.height || 10}
                onChange={(e) =>
                  handleResizeMap(
                    activeMap.width || 10,
                    parseInt(e.target.value) || 1,
                  )
                }
              />
            </div>
          )}
          <div className="hidden md:flex items-center gap-2 text-sm ml-4 border-l border-neutral-700 pl-4">
            <label className="text-neutral-400">Y Layer:</label>
            <button
              onClick={() => setEditLayerY((y) => y - 1)}
              className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
            <span className="w-6 text-center">{editLayerY}</span>
            <button
              onClick={() => setEditLayerY((y) => y + 1)}
              className="p-1 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowAIModal(true)}
            className="p-2 text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-md transition-colors flex items-center gap-1.5 px-3"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline text-sm font-medium">
              Generate
            </span>
          </button>
          <button
            onClick={handleValidateReachability}
            title="Validate Reachability"
            className="p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white rounded-md transition-colors"
          >
            <CheckCircle className="w-4 h-4" />
          </button>
          <button
            onClick={handleCreateMap}
            className="p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={handleTestPlay}
            className="flex items-center gap-2 bg-green-600/20 text-green-400 hover:bg-green-600/30 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            <span className="hidden sm:inline">Play map</span>
          </button>
        </div>
      </div>

      {/* 3D Canvas */}
      <div className="flex-1 relative min-h-0">
        <Canvas camera={{ position: [0, 10, 10], fov: 45 }}>
          <color attach="background" args={["#111111"]} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
          <GameRenderer
            map={activeMap}
            // We can preview the spawn point using the player marker concept
            playerPos={
              activeMap.spawns[0]?.cell as [number, number] | undefined
            }
            playerFacing={
              activeMap.spawns[0]?.facing as [number, number] | undefined
            }
            onCellClick={handleCellClick}
            editLayerY={editLayerY}
          />
          <OrbitControls
            target={[0, 0, 0]}
            maxPolarAngle={Math.PI / 2.2}
            minDistance={2}
            maxDistance={30}
          />
        </Canvas>
      </div>

      {/* Mobile-Friendly Bottom Tool Palette */}
      <div className="shrink-0 bg-neutral-900 border-t border-neutral-800 p-2 sm:p-4 pb-[env(safe-area-inset-bottom)] sm:pb-4 flex justify-between items-center z-10 overflow-x-auto custom-scrollbar">
        <div className="flex gap-2">
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => setCurrentTool(tool.id)}
              className={`flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                currentTool === tool.id
                  ? "bg-neutral-100 text-neutral-900 shadow-sm"
                  : "bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200"
              }`}
            >
              {tool.icon}
              <span>{tool.label}</span>
            </button>
          ))}
        </div>
        {(currentTool === "object" || currentTool === "tile") &&
          (() => {
            const filteredOptions = gamePackage.object_library.filter((o) => {
              if (currentTool === "tile") return o.tags?.includes("tile");
              return !o.tags?.includes("tile");
            });
            return (
              <select
                className="bg-neutral-800 border border-neutral-700 text-sm rounded-md px-2 py-2 outline-none text-white ml-4 flex-shrink-0"
                value={placementObjectId || ""}
                onChange={(e) => setPlacementObjectId(e.target.value)}
              >
                {filteredOptions.length > 0 ? (
                  filteredOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.display_name || o.id}
                    </option>
                  ))
                ) : (
                  <option value="" disabled>
                    No available items
                  </option>
                )}
              </select>
            );
          })()}
        {currentTool === "interact" && (
          <div className="flex items-center gap-3 ml-4">
            <select
              className="bg-neutral-800 border border-neutral-700 text-sm rounded-md px-2 py-2 outline-none text-white flex-shrink-0"
              value={assignDialogueId || ""}
              onChange={(e) => setAssignDialogueId(e.target.value)}
            >
              {gamePackage.dialogue.length > 0 ? (
                gamePackage.dialogue.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.display_name || d.id}
                  </option>
                ))
              ) : (
                <option value="" disabled>
                  No dialogues available
                </option>
              )}
            </select>
            <span className="text-xs text-neutral-400 hidden sm:inline">
              Click a placed object to assign dialogue.
            </span>
          </div>
        )}
        {currentTool === "enemy" && (
          <div className="flex items-center gap-3 ml-4">
            <select
              className="bg-neutral-800 border border-neutral-700 text-sm rounded-md px-2 py-2 outline-none text-white flex-shrink-0"
              value={placementEntityId || ""}
              onChange={(e) => setPlacementEntityId(e.target.value)}
            >
              {gamePackage.entities.length > 0 ? (
                gamePackage.entities.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.display_name || e.id}
                  </option>
                ))
              ) : (
                <option value="" disabled>
                  No entities available
                </option>
              )}
            </select>
            <span className="text-xs text-neutral-400 hidden sm:inline">
              Click a floor tile to place enemy.
            </span>
          </div>
        )}
        {currentTool === "trigger" && (
          <div className="flex items-center gap-3 ml-4">
            <select
              className="bg-neutral-800 border border-neutral-700 text-sm rounded-md px-2 py-2 outline-none text-white flex-shrink-0"
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value as any)}
            >
              <option value="step">Step On</option>
              <option value="interact">Interact</option>
            </select>
            <select
              className="bg-neutral-800 border border-neutral-700 text-sm rounded-md px-2 py-2 outline-none text-white flex-shrink-0"
              value={triggerCutsceneId || ""}
              onChange={(e) => setTriggerCutsceneId(e.target.value)}
            >
              {gamePackage.cutscenes.length > 0 ? (
                gamePackage.cutscenes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.display_name || c.id}
                  </option>
                ))
              ) : (
                <option value="" disabled>
                  No cutscenes available
                </option>
              )}
            </select>
            <span className="text-xs text-neutral-400 hidden sm:inline">
              Click a cell to toggle trigger.
            </span>
          </div>
        )}
      </div>

      {showAIModal && (
        <AIGenerationModal
          title="Generate Map"
          placeholder="e.g. Generate a small 16x16 dungeon room with some obstacles..."
          context={`Available Object Library:\n${JSON.stringify(gamePackage.object_library.map((o) => ({ id: o.id, name: o.display_name, category: o.category })))}\nAvailable Entities:\n${JSON.stringify(gamePackage.entities.map((e) => ({ id: e.id, name: e.display_name })))}`}
          schema={{
            type: "OBJECT",
            properties: {
              id: { type: "STRING" },
              display_name: { type: "STRING" },
              width: { type: "NUMBER" },
              height: { type: "NUMBER" },
              spawns: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    id: { type: "STRING" },
                    cell: { type: "ARRAY", items: { type: "NUMBER" } },
                    facing: { type: "ARRAY", items: { type: "NUMBER" } },
                  },
                },
              },
              cells: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    x: { type: "NUMBER" },
                    z: { type: "NUMBER" },
                    active: { type: "BOOLEAN" },
                    walkable: { type: "BOOLEAN" },
                    blocks_los: { type: "BOOLEAN" },
                    visual_height: { type: "NUMBER" },
                    object_id: {
                      type: "STRING",
                      description:
                        "Optional object ID for tile replacement (e.g., specific ground texture)",
                    },
                  },
                },
              },
              custom_object_placements: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    object_id: {
                      type: "STRING",
                      description: "Must exactly match an available object ID",
                    },
                    cell: { type: "ARRAY", items: { type: "NUMBER" } },
                    facing: { type: "ARRAY", items: { type: "NUMBER" } },
                  },
                },
              },
              entity_placements: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    entity_id: {
                      type: "STRING",
                      description: "Must exactly match an available entity ID",
                    },
                    cell: { type: "ARRAY", items: { type: "NUMBER" } },
                  },
                },
              },
            },
            required: [
              "id",
              "display_name",
              "width",
              "height",
              "spawns",
              "cells",
            ],
          }}
          onGenerate={(data) => {
            const cw = data.width || 10;
            const ch = data.height || 10;
            const newCells: CellData[] = [];

            const minX = -Math.floor(cw / 2);
            const maxX = Math.floor((cw - 1) / 2);
            const minZ = -Math.floor(ch / 2);
            const maxZ = Math.floor((ch - 1) / 2);

            const genCells = data.cells || [];
            for (let x = minX; x <= maxX; x++) {
              for (let z = minZ; z <= maxZ; z++) {
                const existing = genCells.find(
                  (c: any) => c.x === x && c.z === z,
                );
                if (existing) {
                  newCells.push({
                    ...existing,
                    active: existing.active ?? true,
                    walkable: existing.walkable ?? true,
                    blocks_los: existing.blocks_los ?? false,
                    height: existing.height || 0,
                    visual_height: existing.visual_height || 0,
                    terrain: existing.terrain || "default",
                  });
                } else {
                  newCells.push({
                    x,
                    y: 0,
                    z,
                    active: true,
                    walkable: true,
                    blocks_los: false,
                    height: 0,
                    visual_height: 0,
                    terrain: "default",
                    surface_tag: "none",
                  });
                }
              }
            }

            const newMap: MapData = {
              id: `map_${Date.now()}`,
              display_name: data.display_name || "Generated Map",
              width: cw,
              height: ch,
              spawns: data.spawns || [],
              cells: newCells,
              props: [],
              custom_object_placements: data.custom_object_placements || [],
              entity_placements: data.entity_placements || [],
              triggers: [],
              exits: [],
            };
            addMap(newMap);
            setActiveMapId(newMap.id);
          }}
          onClose={() => setShowAIModal(false)}
        />
      )}
    </div>
  );
}
