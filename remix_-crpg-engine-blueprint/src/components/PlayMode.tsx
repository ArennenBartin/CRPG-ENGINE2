import React, { useState, useEffect, useCallback, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, OrthographicCamera } from "@react-three/drei";
import { useEngineStore } from "../store/engineStore";
import { usePlayStore } from "../store/playStore";
import { GameRenderer } from "./GameRenderer";
import { MapData, CellData } from "../schema/game";
import {
  getPlacementFootprint,
  placementBlocksCell,
  placementOccupiesCell,
} from "../utils/objectFootprint";
import {
  Briefcase,
  X,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Hand,
  Sparkles,
} from "lucide-react";

// Create a basic 5x5 test map for Milestone B
const createTestMap = (): MapData => {
  const cells: CellData[] = [];
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      // Make one cell blocked to test explaining why
      const isBlocked = x === 1 && z === 1;
      cells.push({
        x,
        y: 0,
        z,
        active: true,
        walkable: !isBlocked,
        blocks_los: isBlocked,
        height: 0,
        visual_height: isBlocked ? 1 : 0,
        terrain: "default",
        surface_tag: "none",
      });
    }
  }
  return {
    id: "map_test_01",
    display_name: "Test Grid",
    width: 5,
    height: 5,
    spawns: [{ id: "start", cell: [0, 0], facing: [0, -1] }],
    cells,
    props: [],
    custom_object_placements: [],
    entity_placements: [],
    triggers: [],
    exits: [],
  };
};

export function PlayMode() {
  const { gamePackage } = useEngineStore();
  const {
    saveData,
    logMessages,
    initSave,
    updatePlayer,
    addLog,
    resetRun,
    activeDialogueId,
    activeDialogueNodeId,
    advanceDialogue,
    endDialogue,
    setQuestState,
    updatePlayerHp,
    activeShopId,
    openShop,
    closeShop,
    updateMoney,
  } = usePlayStore();
  const [activeMap, setActiveMap] = useState<MapData | null>(null);

  const [activeCutscene, setActiveCutscene] = useState<any | null>(null);
  const [cutsceneActionIndex, setCutsceneActionIndex] = useState(0);

  const [showInventory, setShowInventory] = useState(false);
  const [showSkills, setShowSkills] = useState(false);
  const [targetingSkillId, setTargetingSkillId] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<[number, number] | null>(null);
  const [isIsometric, setIsIsometric] = useState(true);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);

  const moveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const handleMoveRef = useRef<((dx: number, dz: number) => void) | null>(null);
  const waitRef = useRef<(() => void) | null>(null);
  const controlsRef = useRef<any>(null);

  const computeTargetPattern = useCallback(
    (targetX?: number, targetZ?: number) => {
      if (!targetingSkillId || !saveData) return [];
      const skill = gamePackage.abilities.find(
        (s) => s.id === targetingSkillId,
      );
      if (!skill) return [];

      const cx = saveData.player.cell[0];
      const cz = saveData.player.cell[1];
      const hx = targetX !== undefined ? targetX : hoveredCell?.[0];
      const hz = targetZ !== undefined ? targetZ : hoveredCell?.[1];

      if (hx === undefined || hz === undefined) return [];

      const dist = Math.abs(cx - hx) + Math.abs(cz - hz);
      if (dist > skill.range) return []; // Out of range

      const pattern: { x: number; z: number }[] = [];

      if (skill.targeting === "single") {
        pattern.push({ x: hx, z: hz });
      } else if (skill.targeting === "cross") {
        pattern.push(
          { x: hx, z: hz },
          { x: hx - 1, z: hz },
          { x: hx + 1, z: hz },
          { x: hx, z: hz - 1 },
          { x: hx, z: hz + 1 },
        );
      } else if (skill.targeting === "block") {
        for (let dx = -1; dx <= 1; dx++) {
          for (let dz = -1; dz <= 1; dz++) {
            pattern.push({ x: hx + dx, z: hz + dz });
          }
        }
      } else if (skill.targeting === "line") {
        const dx = Math.sign(hx - cx);
        const dz = Math.sign(hz - cz);
        for (let i = 1; i <= skill.range; i++) {
          pattern.push({ x: cx + dx * i, z: cz + dz * i });
        }
      } else if (skill.targeting === "cone") {
        // Simple cone: if facing north (dz=-1), widen along x
        const dx = Math.sign(hx - cx);
        const dz = Math.sign(hz - cz);
        if (Math.abs(dx) > Math.abs(dz)) {
          // Horizontal cone
          for (let i = 1; i <= skill.range; i++) {
            for (let w = -i; w <= i; w++)
              pattern.push({ x: cx + dx * i, z: cz + w });
          }
        } else {
          // Vertical cone
          for (let i = 1; i <= skill.range; i++) {
            for (let w = -i; w <= i; w++)
              pattern.push({ x: cx + w, z: cz + dz * i });
          }
        }
      }
      return pattern;
    },
    [targetingSkillId, hoveredCell, saveData, gamePackage],
  );

  const handleCellHover = useCallback(
    (x: number, z: number) => {
      if (targetingSkillId) setHoveredCell([x, z]);
    },
    [targetingSkillId],
  );

  const handlePointerOut = useCallback(() => {
    setHoveredCell(null);
  }, []);

  const handleCellClick = useCallback(
    (x: number, z: number) => {
      if (!targetingSkillId || !saveData || !activeMap) return;
      const skill = gamePackage.abilities.find(
        (s) => s.id === targetingSkillId,
      );
      if (!skill) return;

      // Require a tap to select first if using touch, or allow direct click if hovered
      if (hoveredCell?.[0] !== x || hoveredCell?.[1] !== z) {
        setHoveredCell([x, z]);
        return;
      }

      const pattern = computeTargetPattern(x, z);
      if (pattern.length === 0) {
        addLog("Invalid target or out of range.");
        setTargetingSkillId(null);
        return;
      }

      // Check Costs
      if ((saveData.playerStats.energy || 0) < skill.ap_cost) {
        addLog("Not enough AP/Energy to cast.");
        setTargetingSkillId(null);
        return;
      }
      if ((saveData.playerStats.mp ?? 10) < skill.mp_cost) {
        addLog("Not enough MP to cast.");
        setTargetingSkillId(null);
        return;
      }

      usePlayStore.getState().updatePlayerStats({
        energy: (saveData.playerStats.energy || 0) - skill.ap_cost,
      });
      // Use proper fallback if state didn't have MP
      if (saveData.playerStats.mp === undefined) {
        usePlayStore.getState().updatePlayerStats({ mp: 10, max_mp: 10 });
      }
      usePlayStore.getState().updatePlayerMp(-skill.mp_cost);

      addLog(`Casted ${skill.display_name}!`);

      // Apply Payloads to all valid cells in pattern
      const nextSavedEntities = {
        ...(usePlayStore.getState().saveData?.entity_states || {}),
      };
      let hasEntityUpdate = false;

      pattern.forEach((targetCell) => {
        const cellDef = activeMap.cells.find(
          (c) => c.x === targetCell.x && c.z === targetCell.z,
        );
        if (!cellDef) return; // Optional logic: Surface Tag reactions

        // Element + Surface Reaction (placeholder for 4.2 Environmental Chemistry)

        // Apply to entities
        activeMap.entity_placements?.forEach((e, idx) => {
          const key = `ent_${e.entity_id}_${idx}`;
          const est = nextSavedEntities[key] || { cell: [...e.cell] };
          const eData = gamePackage.entities.find(
            (ent) => ent.id === e.entity_id,
          );

          if (
            !est.dead &&
            est.cell[0] === targetCell.x &&
            est.cell[1] === targetCell.z
          ) {
            let curHp = est.hp !== undefined ? est.hp : eData?.max_hp || 10;

            for (const payload of skill.payloads) {
              if (payload.type === "damage" && payload.value) {
                curHp -= payload.value;
                addLog(
                  `Hit ${eData?.display_name} for ${payload.value} damage!`,
                );
              } else if (payload.type === "heal" && payload.value) {
                curHp = Math.min(eData?.max_hp || 10, curHp + payload.value);
                addLog(
                  `Healed ${eData?.display_name} for ${payload.value} HP.`,
                );
              }
            }

            if (curHp <= 0) {
              est.dead = true;
              curHp = 0;
              addLog(`${eData?.display_name} died!`);
            }
            est.hp = curHp;
            nextSavedEntities[key] = est;
            hasEntityUpdate = true;
          }
        });

        // Look for player hit
        if (
          saveData.player.cell[0] === targetCell.x &&
          saveData.player.cell[1] === targetCell.z
        ) {
          for (const payload of skill.payloads) {
            if (payload.type === "damage" && payload.value) {
              usePlayStore.getState().updatePlayerHp(-payload.value);
              addLog(
                `You were hit for ${payload.value} damage by your own spell!`,
              );
            } else if (payload.type === "heal" && payload.value) {
              usePlayStore.getState().updatePlayerHp(payload.value);
            }
          }
        }
      });

      if (hasEntityUpdate) {
        usePlayStore.getState().updatePlayerStats({}); // trigger re-render
        // A direct state updater for all entities in playStore would be better, but we can do a dummy update
        // to force save update, wait, let's use the actual state
        usePlayStore.setState((state) => ({
          saveData: state.saveData
            ? {
                ...state.saveData,
                entity_states: nextSavedEntities,
              }
            : null,
        }));
      }

      setTargetingSkillId(null);
      setHoveredCell(null);
    },
    [
      targetingSkillId,
      saveData,
      activeMap,
      computeTargetPattern,
      gamePackage.abilities,
      gamePackage.entities,
      hoveredCell,
      addLog,
    ],
  );

  const computeTargetPatternMemo = computeTargetPattern();

  const isEnemyNearbyRef = useRef<(() => boolean) | null>(null);
  const keysDownRef = useRef<Set<string>>(new Set());
  const repeatStateRef = useRef({
    dx: 0,
    dz: 0,
    startTime: 0,
    lastTick: 0,
    active: false,
  });

  const simulateKey = useCallback((key: string, isDown: boolean) => {
    if (isDown) keysDownRef.current.add(key.toLowerCase());
    else keysDownRef.current.delete(key.toLowerCase());
  }, []);

  useEffect(() => {
    isEnemyNearbyRef.current = () => {
      if (!saveData || !activeMap) return false;
      const px = saveData.player.cell[0];
      const pz = saveData.player.cell[1];

      for (let i = 0; i < activeMap.entity_placements.length; i++) {
        const p = activeMap.entity_placements[i];
        const key = `ent_${p.entity_id}_${i}`;
        const state = saveData.entity_states?.[key];
        if (state?.dead) continue;

        const ex = state?.cell ? state.cell[0] : p.cell[0];
        const ez = state?.cell ? state.cell[1] : p.cell[1];

        const dist = Math.abs(px - ex) + Math.abs(pz - ez);
        if (dist <= 2) {
          const entityData = useEngineStore
            .getState()
            .gamePackage.entities.find((e) => e.id === p.entity_id);
          if (entityData && !entityData.is_npc) {
            return true;
          }
        }
      }
      return false;
    };
  }, [saveData, activeMap]);

  // Cutscene Runner
  useEffect(() => {
    if (
      !activeCutscene ||
      activeDialogueId !== null ||
      activeDocumentId !== null ||
      activeShopId !== null
    )
      return;

    let isCancelled = false;

    const runAction = async () => {
      const action = activeCutscene.actions[cutsceneActionIndex];
      if (!action) {
        setActiveCutscene(null);
        setCutsceneActionIndex(0);
        return;
      }

      const finishAction = () => {
        if (!isCancelled) setCutsceneActionIndex((prev) => prev + 1);
      };

      if (action.type === "wait") {
        setTimeout(finishAction, action.duration || 1000);
      } else if (action.type === "show_dialogue") {
        usePlayStore
          .getState()
          .startDialogue(action.dialogue_id, action.node_id || "start");
        finishAction();
      } else if (action.type === "set_switch") {
        usePlayStore
          .getState()
          .setFlag(action.switch_id, action.switch_value ?? true);
        finishAction();
      } else if (action.type === "move_player") {
        usePlayStore
          .getState()
          .updatePlayer(
            action.cell,
            action.facing ||
              usePlayStore.getState().saveData?.player.facing || [0, 1],
          );
        finishAction();
      } else if (action.type === "move_entity") {
        finishAction();
      } else if (action.type === "teleport_player") {
        if (
          action.map_id &&
          action.map_id !== usePlayStore.getState().saveData?.current_map_id
        ) {
          usePlayStore
            .getState()
            .loadMap(
              action.map_id,
              action.cell || [0, 0],
              action.facing || [0, -1],
            );
        } else {
          usePlayStore
            .getState()
            .updatePlayer(action.cell || [0, 0], action.facing || [0, -1]);
        }
        finishAction();
      } else if (action.type === "give_item") {
        if (action.item_id) {
          usePlayStore.getState().giveItem(action.item_id, action.amount || 1);
          const item = useEngineStore
            .getState()
            .gamePackage.items.find((i) => i.id === action.item_id);
          if (item)
            usePlayStore
              .getState()
              .addLog(`Obtained ${action.amount || 1}x ${item.display_name}.`);
        }
        finishAction();
      } else if (action.type === "remove_item") {
        if (action.item_id) {
          usePlayStore
            .getState()
            .removeItem(action.item_id, action.amount || 1);
        }
        finishAction();
      } else if (action.type === "set_player_sprite") {
        usePlayStore.getState().setPlayerSprite(action.sprite_id);
        finishAction();
      } else if (action.type === "read_document") {
        if (action.document_id) {
          setActiveDocumentId(action.document_id);
        }
        finishAction();
      } else if (action.type === "heal_player") {
        usePlayStore.getState().updatePlayerHp(action.amount || 20);
        finishAction();
      } else if (action.type === "give_currency") {
        usePlayStore.getState().updateMoney(action.amount || 1);
        finishAction();
      } else if (action.type === "remove_currency") {
        usePlayStore.getState().updateMoney(-(action.amount || 1));
        finishAction();
      } else if (action.type === "open_shop") {
        if (action.shop_id) {
          usePlayStore.getState().openShop(action.shop_id);
        }
        finishAction();
      } else {
        finishAction();
      }
    };

    runAction();

    return () => {
      isCancelled = true;
    };
  }, [
    activeCutscene,
    cutsceneActionIndex,
    activeDialogueId,
    activeDocumentId,
    activeShopId,
  ]);

  useEffect(() => {
    let animId: number;

    const loop = (time: number) => {
      animId = requestAnimationFrame(loop);

      if (
        activeCutscene?.is_blocking ||
        showInventory ||
        showSkills ||
        targetingSkillId ||
        activeDialogueId ||
        activeShopId ||
        activeDocumentId
      ) {
        repeatStateRef.current.active = false;
        return;
      }
      if (
        saveData?.playerStats.hp !== undefined &&
        saveData.playerStats.hp <= 0
      ) {
        repeatStateRef.current.active = false;
        return;
      }

      let ax = 0;
      let az = 0;
      let wait = false;
      const keys = keysDownRef.current;

      if (keys.has("arrowup") || keys.has("w")) az -= 1;
      if (keys.has("arrowdown") || keys.has("s")) az += 1;
      if (keys.has("arrowleft") || keys.has("a")) ax -= 1;
      if (keys.has("arrowright") || keys.has("d")) ax += 1;
      if (keys.has("z") || keys.has(".")) wait = true;

      const isPressing = ax !== 0 || az !== 0 || wait;

      if (isPressing) {
        let camAngle = controlsRef.current?.getAzimuthalAngle() || 0;
        camAngle = Math.round(camAngle / (Math.PI / 4)) * (Math.PI / 4);

        const cosDist = Math.cos(camAngle);
        const sinDist = Math.sin(camAngle);

        const rx = Math.round(ax * cosDist + az * sinDist);
        const rz = Math.round(-ax * sinDist + az * cosDist);

        const state = repeatStateRef.current;
        if (!state.active || state.dx !== rx || state.dz !== rz) {
          state.active = true;
          state.dx = rx;
          state.dz = rz;
          state.startTime = time;
          state.lastTick = time;
          if (wait) {
            if (waitRef.current) waitRef.current();
          } else {
            if (handleMoveRef.current && (rx !== 0 || rz !== 0))
              handleMoveRef.current(rx, rz);
          }
        } else {
          const isEnemy = isEnemyNearbyRef.current
            ? isEnemyNearbyRef.current()
            : false;
          if (!isEnemy) {
            const holdDuration = time - state.startTime;
            if (holdDuration > 400) {
              const tickDiff = time - state.lastTick;
              if (tickDiff >= 150) {
                state.lastTick = time;
                if (wait) {
                  if (waitRef.current) waitRef.current();
                } else {
                  if (handleMoveRef.current && (rx !== 0 || rz !== 0))
                    handleMoveRef.current(rx, rz);
                }
              }
            }
          }
        }
      } else {
        repeatStateRef.current.active = false;
      }
    };

    animId = requestAnimationFrame(loop);

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)
      ) {
        if (e.target === document.body) e.preventDefault();
      }
      keysDownRef.current.add(e.key.toLowerCase());

      // single press actions
      if (!e.repeat) {
        switch (e.key) {
          case " ":
          case "Enter":
            handleAct();
            break;
          case "i":
          case "I":
            setShowInventory((prev) => !prev);
            break;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    activeMap,
    saveData,
    activeCutscene,
    showInventory,
    showSkills,
    targetingSkillId,
    activeDialogueId,
    activeShopId,
    activeDocumentId,
  ]);

  useEffect(() => {
    // If maps exist, load the selected one, or the first one, else use the test map
    let mapToLoad = null;
    const storeMapId = useEngineStore.getState().selectedMapId;

    if (storeMapId) {
      mapToLoad = gamePackage.maps.find((m) => m.id === storeMapId) || null;
    }

    if (!mapToLoad) {
      mapToLoad = gamePackage.maps.length > 0 ? gamePackage.maps[0] : null;
    }

    if (!mapToLoad) {
      mapToLoad = createTestMap();
    }
    setActiveMap(mapToLoad);

    // Initialize save if missing or map mismatch
    if (!saveData || saveData.current_map_id !== mapToLoad.id) {
      const spawn =
        mapToLoad.spawns.length > 0
          ? mapToLoad.spawns[0]
          : {
              cell: [0, 0] as [number, number],
              facing: [0, -1] as [number, number],
            };
      initSave(
        mapToLoad.id,
        spawn.cell,
        spawn.facing,
        gamePackage.metadata.version,
      );
    }
  }, [
    gamePackage.maps,
    gamePackage.metadata.version,
    saveData?.current_map_id,
  ]);

  useEffect(() => {
    if (!activeMap) return;
    const loadTriggers =
      activeMap.triggers?.filter((t) => t.type === "on_load") || [];
    for (const trigger of loadTriggers) {
      const flags = usePlayStore.getState().saveData?.flags || {};
      const conditionsMet = trigger.conditions.every(
        (c) => !!flags[c.switch_id] === c.expected_value,
      );
      const runFlag = `trig_run_${trigger.id}`;
      if (conditionsMet && !(trigger.once && flags[runFlag])) {
        if (trigger.once) usePlayStore.getState().setFlag(runFlag, true);
        const cutscene = useEngineStore
          .getState()
          .gamePackage.cutscenes.find((c) => c.id === trigger.cutscene_id);
        if (cutscene) {
          setActiveCutscene(cutscene);
          break; // Only run one cutscene at a time
        }
      }
    }
  }, [activeMap?.id]);

  const pumpEngine = () => {
    usePlayStore.setState((state) => {
      const sData = state.saveData;
      const gp = useEngineStore.getState().gamePackage;
      if (!activeMap || !sData) return state;

      let playerHp = sData.playerStats.hp;
      let playerEnergy = sData.playerStats.energy || 0;
      const playerSpeed = sData.playerStats.speed || 10;
      let playerCell = [...sData.player.cell];

      const messages: string[] = [];
      let nextEntities = { ...(sData.entity_states || {}) };

      const mapEntities =
        activeMap.entity_placements
          ?.map((p, index) => {
            const def = gp.entities.find((e) => e.id === p.entity_id);
            // Use instance key
            const key = `ent_${p.entity_id}_${index}`;
            const saved = nextEntities[key] || {};
            return {
              key,
              def,
              cell: saved.cell || p.cell,
              hp: saved.hp ?? def?.max_hp ?? 10,
              energy: saved.energy ?? 0,
              isDead: !!saved.dead,
            };
          })
          .filter((n) => n.def && !n.isDead) || [];

      let iterations = 0;
      // Pump until player has 1000 energy or dead
      while (iterations++ < 1000) {
        if (playerEnergy >= 1000) break;
        if (playerHp <= 0) break;

        // Find NPC ready to act
        const readyNpc = mapEntities.find((n) => n.energy >= 1000 && !n.isDead);

        if (readyNpc) {
          readyNpc.energy -= 1000;
          if (!readyNpc.def!.is_npc) {
            const dist =
              Math.abs(playerCell[0] - readyNpc.cell[0]) +
              Math.abs(playerCell[1] - readyNpc.cell[1]);
            if (dist === 1) {
              const dmg = Math.max(
                1,
                readyNpc.def!.attack - sData.playerStats.defense,
              );
              playerHp -= dmg;
              messages.push(
                `${readyNpc.def!.display_name} hits you for ${dmg}!`,
              );
              if (playerHp <= 0) {
                messages.push("You have died.");
                break;
              }
            } else if (dist <= 8) {
              // Quick lookups
              const walkableMap = new Set(
                activeMap.cells
                  .filter((c) => c.walkable !== false)
                  .filter((c) => {
                    if (c.object_id) {
                      const objDef = gp.object_library.find(
                        (o) => o.id === c.object_id,
                      );
                      if (objDef && objDef.collision?.profile !== "none") {
                        return false;
                      }
                    }

                    return true;
                  })
                  .map((c) => `${c.x},${c.z}`),
              );
              activeMap.custom_object_placements?.forEach((placement) => {
                const objDef = gp.object_library.find(
                  (o) => o.id === placement.object_id,
                );
                if (!objDef || objDef.collision?.profile === "none") return;

                getPlacementFootprint(placement, objDef).forEach(([x, z]) => {
                  walkableMap.delete(`${x},${z}`);
                });
              });
              const occupiedMap = new Set(
                mapEntities
                  .filter((n) => !n.isDead)
                  .map((n) => `${n.cell[0]},${n.cell[1]}`),
              );

              // BFS Pathfinding towards player
              const q: { x: number; z: number; path: [number, number][] }[] = [
                { x: readyNpc.cell[0], z: readyNpc.cell[1], path: [] },
              ];
              const visited = new Set<string>();
              visited.add(`${readyNpc.cell[0]},${readyNpc.cell[1]}`);
              let nextStep: [number, number] | null = null;
              let closestDist = dist;

              while (q.length > 0) {
                const curr = q.shift()!;
                const cellDist =
                  Math.abs(curr.x - playerCell[0]) +
                  Math.abs(curr.z - playerCell[1]);

                if (cellDist === 1) {
                  if (curr.path.length > 0) nextStep = curr.path[0];
                  break;
                }
                if (curr.path.length > 8) continue;

                const moves = [
                  [0, -1],
                  [0, 1],
                  [-1, 0],
                  [1, 0],
                ];
                for (const m of moves) {
                  const nx = curr.x + m[0];
                  const nz = curr.z + m[1];
                  const key = `${nx},${nz}`;
                  if (!visited.has(key)) {
                    visited.add(key);
                    if (walkableMap.has(key) && !occupiedMap.has(key)) {
                      q.push({ x: nx, z: nz, path: [...curr.path, [nx, nz]] });
                    }
                  }
                }
              }

              if (nextStep) {
                readyNpc.cell = [nextStep[0], nextStep[1]];
              } else {
                // Fallback to simple greedy move if path blocked
                const dx = playerCell[0] - readyNpc.cell[0];
                const dz = playerCell[1] - readyNpc.cell[1];
                const mx =
                  Math.abs(dx) > Math.abs(dz)
                    ? Math.sign(dx)
                    : dx !== 0
                      ? Math.sign(dx)
                      : 0;
                const mz =
                  Math.abs(dz) > Math.abs(dx)
                    ? Math.sign(dz)
                    : dz !== 0
                      ? Math.sign(dz)
                      : 0;
                let nx = readyNpc.cell[0] + mx;
                let nz = readyNpc.cell[1] + mz;

                if (mx !== 0 && mz !== 0) {
                  nz = readyNpc.cell[1];
                }

                if (
                  walkableMap.has(`${nx},${nz}`) &&
                  !occupiedMap.has(`${nx},${nz}`) &&
                  !(playerCell[0] === nx && playerCell[1] === nz)
                ) {
                  readyNpc.cell = [nx, nz];
                }
              }
            }
          }
          nextEntities[readyNpc.key] = {
            cell: readyNpc.cell,
            energy: readyNpc.energy,
            hp: readyNpc.hp,
            dead: readyNpc.isDead,
          };
        } else {
          // Tick time forward
          playerEnergy += playerSpeed;
          mapEntities.forEach((n) => {
            n.energy += n.def!.speed || 10;
            nextEntities[n.key] = {
              cell: n.cell,
              hp: n.hp,
              energy: n.energy,
              dead: n.isDead,
            };
          });
        }
      }

      return {
        saveData: {
          ...sData,
          playerStats: {
            ...sData.playerStats,
            hp: playerHp,
            energy: playerEnergy,
          },
          entity_states: nextEntities,
        },
        logMessages:
          messages.length > 0
            ? [...state.logMessages, ...messages].slice(-20)
            : state.logMessages,
      };
    });
  };

  useEffect(() => {
    // Automatically pump engine if player energy drops below 1000
    if (
      saveData &&
      (saveData.playerStats.energy || 0) < 1000 &&
      (saveData.playerStats.hp || 0) > 0
    ) {
      pumpEngine();
    }
  }, [saveData?.playerStats.energy, saveData?.playerStats.hp, activeMap]);

  const performWait = useCallback(() => {
    const energy = usePlayStore.getState().saveData?.playerStats.energy || 0;
    if (energy >= 1000) {
      usePlayStore.getState().updatePlayerStats({ energy: energy - 1000 });
      usePlayStore.getState().updatePlayerHp(1);
      usePlayStore.getState().updatePlayerMp(1);
      usePlayStore
        .getState()
        .addLog("You wait a turn. Restored 1 HP and 1 MP.");
    }
  }, []);

  useEffect(() => {
    waitRef.current = performWait;
  }, [performWait]);

  const handleMove = useCallback(
    (dx: number, dz: number) => {
      if (!activeMap || !saveData) return;
      if (saveData.playerStats.hp <= 0) return;
      if ((saveData.playerStats.energy || 0) < 1000) return;

      let turnConsumed = false;
      const newFacing = [dx, dz] as [number, number];
      const nx = saveData.player.cell[0] + dx;
      const nz = saveData.player.cell[1] + dz;

      const currentCell = activeMap.cells.find(
        (c) =>
          c.x === saveData.player.cell[0] && c.z === saveData.player.cell[1],
      );
      const targetCell = activeMap.cells.find((c) => c.x === nx && c.z === nz);

      // Check collisions
      let blocked = false;
      if (
        !targetCell ||
        !targetCell.walkable ||
        (targetCell.visual_height || 0) - (currentCell?.visual_height || 0) > 1
      ) {
        blocked = true;
      }

      // Object Collisions
      if (targetCell?.object_id) {
        const cellObjDef = useEngineStore
          .getState()
          .gamePackage.object_library.find(
            (o) => o.id === targetCell.object_id,
          );
        if (cellObjDef && cellObjDef.collision?.profile !== "none")
          blocked = true;
      }
      const blockingPlacement = activeMap.custom_object_placements.find((p) => {
        const objDef = useEngineStore
          .getState()
          .gamePackage.object_library.find((o) => o.id === p.object_id);
        return placementBlocksCell(p, objDef, nx, nz);
      });
      if (blockingPlacement) blocked = true;

      // Entity Collisions
      const entityIndex = activeMap.entity_placements?.findIndex((e, idx) => {
        const key = `ent_${e.entity_id}_${idx}`;
        const est = (saveData.entity_states || {})[key];
        const cx = est?.cell?.[0] ?? e.cell[0];
        const cz = est?.cell?.[1] ?? e.cell[1];
        return cx === nx && cz === nz && !est?.dead;
      });

      const entityPlacement =
        entityIndex !== undefined && entityIndex >= 0
          ? activeMap.entity_placements[entityIndex]
          : undefined;
      const entityKey = entityPlacement
        ? `ent_${entityPlacement.entity_id}_${entityIndex}`
        : "";

      if (entityPlacement) {
        const entityData = useEngineStore
          .getState()
          .gamePackage.entities.find((e) => e.id === entityPlacement.entity_id);
        if (entityData) {
          updatePlayer(saveData.player.cell, newFacing); // update facing

          if (entityData.is_npc) {
            if (entityData.dialogue_id) {
              const dialogue = useEngineStore
                .getState()
                .gamePackage.dialogue.find(
                  (d) => d.id === entityData.dialogue_id,
                );
              if (dialogue && dialogue.nodes.length > 0) {
                usePlayStore
                  .getState()
                  .startDialogue(dialogue.id, dialogue.nodes[0].id);
                addLog(
                  `Started conversation with ${entityData.display_name}...`,
                );
              }
            }
            turnConsumed = true;
          } else {
            // Combat Action
            const est = (saveData.entity_states || {})[entityKey] || {
              hp: entityData.max_hp,
            };
            const dmg = Math.max(
              1,
              saveData.playerStats.attack - entityData.defense,
            );
            est.hp = (est.hp ?? entityData.max_hp) - dmg;
            addLog(`You hit ${entityData.display_name} for ${dmg}!`);
            if (est.hp <= 0) {
              est.dead = true;
              addLog(`${entityData.display_name} dies!`);
            }
            usePlayStore.getState().updateEntityState(entityKey, est);
            turnConsumed = true;
          }
        }
      }

      if (!entityPlacement) {
        if (blocked) {
          updatePlayer(saveData.player.cell, newFacing);
        } else {
          updatePlayer([nx, nz], newFacing);
          addLog(`Moved to [${nx}, ${nz}].`);
          turnConsumed = true;

          // Check step triggers
          const trigger = activeMap.triggers?.find(
            (t) =>
              t.type === "step" && t.cell?.[0] === nx && t.cell?.[1] === nz,
          );
          if (trigger) {
            const flags = usePlayStore.getState().saveData?.flags || {};
            const conditionsMet = trigger.conditions.every(
              (c) => !!flags[c.switch_id] === c.expected_value,
            );
            const runFlag = `trig_run_${trigger.id}`;
            if (conditionsMet && !(trigger.once && flags[runFlag])) {
              if (trigger.once) usePlayStore.getState().setFlag(runFlag, true);
              const cutscene = useEngineStore
                .getState()
                .gamePackage.cutscenes.find(
                  (c) => c.id === trigger.cutscene_id,
                );
              if (cutscene) setActiveCutscene(cutscene);
            }
          }
        }
      }

      if (turnConsumed) {
        usePlayStore.getState().updatePlayerStats({
          energy: (saveData.playerStats.energy || 0) - 1000,
        });
      }
    },
    [activeMap, saveData],
  );

  useEffect(() => {
    handleMoveRef.current = handleMove;
  }, [handleMove]);

  const handleAct = () => {
    if (!activeMap || !saveData) return;
    if (saveData.playerStats.hp <= 0) return;
    if (activeCutscene && activeCutscene.is_blocking) return;
    if ((saveData.playerStats.energy || 0) < 1000) return;
    let turnConsumed = false;
    const { cell, facing } = saveData.player;
    const tx = cell[0] + facing[0];
    const tz = cell[1] + facing[1];

    // Check interact triggers on target cell
    const trigger = activeMap.triggers?.find(
      (t) => t.type === "interact" && t.cell?.[0] === tx && t.cell?.[1] === tz,
    );
    if (trigger) {
      const flags = usePlayStore.getState().saveData?.flags || {};
      const conditionsMet = trigger.conditions.every(
        (c) => !!flags[c.switch_id] === c.expected_value,
      );
      const runFlag = `trig_run_${trigger.id}`;
      if (conditionsMet && !(trigger.once && flags[runFlag])) {
        if (trigger.once) usePlayStore.getState().setFlag(runFlag, true);
        const cutscene = useEngineStore
          .getState()
          .gamePackage.cutscenes.find((c) => c.id === trigger.cutscene_id);
        if (cutscene) {
          setActiveCutscene(cutscene);
          return;
        }
      }
    }

    // Check for entity interaction first
    const entityIndex = activeMap.entity_placements?.findIndex((e, idx) => {
      const key = `ent_${e.entity_id}_${idx}`;
      const est = (saveData.entity_states || {})[key];
      const cx = est?.cell?.[0] ?? e.cell[0];
      const cz = est?.cell?.[1] ?? e.cell[1];
      return cx === tx && cz === tz && !est?.dead;
    });

    const entityPlacement =
      entityIndex !== undefined && entityIndex >= 0
        ? activeMap.entity_placements[entityIndex]
        : undefined;
    if (entityPlacement) {
      const entityData = useEngineStore
        .getState()
        .gamePackage.entities.find((e) => e.id === entityPlacement.entity_id);
      if (entityData && entityData.is_npc) {
        if (entityData.dialogue_id) {
          const dialogue = useEngineStore
            .getState()
            .gamePackage.dialogue.find((d) => d.id === entityData.dialogue_id);
          if (dialogue && dialogue.nodes.length > 0) {
            usePlayStore
              .getState()
              .startDialogue(dialogue.id, dialogue.nodes[0].id);
            addLog(`Started conversation with ${entityData.display_name}...`);
          } else {
            addLog(`${entityData.display_name} has nothing to say.`);
          }
        } else {
          addLog(`${entityData.display_name} ignores you.`);
        }
        turnConsumed = true;
      }
    }

    // Check object placements
    const placement = activeMap.custom_object_placements.find((p) => {
      const objDef = useEngineStore
        .getState()
        .gamePackage.object_library.find((o) => o.id === p.object_id);
      return placementOccupiesCell(p, objDef, tx, tz);
    });
    if (placement && placement.dialogue_id) {
      const dialogue = useEngineStore
        .getState()
        .gamePackage.dialogue.find((d) => d.id === placement.dialogue_id);
      if (dialogue && dialogue.nodes.length > 0) {
        usePlayStore
          .getState()
          .startDialogue(dialogue.id, dialogue.nodes[0].id);
        addLog(`Started conversation with ${dialogue.nodes[0].speaker}...`);
        return;
      }
    }

    const targetCell = activeMap.cells.find((c) => c.x === tx && c.z === tz);
    if (!targetCell) {
      addLog("Nothing there.");
      return;
    }

    addLog(`Interacted with [${tx}, ${tz}]. Nothing happened.`);
    turnConsumed = true;
    if (turnConsumed)
      usePlayStore.getState().updatePlayerStats({
        energy: (saveData.playerStats.energy || 0) - 1000,
      });
  };

  if (!activeMap || !saveData) {
    return (
      <div className="flex-1 flex items-center justify-center">
        Loading map...
      </div>
    );
  }

  const { cell: playerPos, facing: playerFacing } = saveData.player;

  return (
    <div className="flex flex-col h-full bg-neutral-950 relative">
      <div className="flex-1 relative min-h-0">
        <Canvas
          camera={{
            position: isIsometric ? [30, 30, 30] : [0, 8, 8],
            fov: isIsometric ? 18 : 45,
          }}
        >
          <color attach="background" args={["#111111"]} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
          <GameRenderer
            map={activeMap}
            playerPos={playerPos}
            playerFacing={playerFacing}
            playerSpriteId={saveData.player?.sprite_id}
            onCellClick={targetingSkillId ? handleCellClick : undefined}
            onCellHover={targetingSkillId ? handleCellHover : undefined}
            onPointerOut={handlePointerOut}
            targetPattern={computeTargetPatternMemo}
            hoveredCell={hoveredCell}
            entityStates={saveData.entity_states}
          />
          <OrbitControls
            ref={controlsRef}
            target={[playerPos[0], 0, playerPos[1]]}
            minAzimuthAngle={isIsometric ? Math.PI / 4 : undefined}
            maxAzimuthAngle={isIsometric ? Math.PI / 4 : undefined}
            minPolarAngle={isIsometric ? Math.PI / 3 : undefined}
            maxPolarAngle={isIsometric ? Math.PI / 3 : Math.PI / 2.2}
            minDistance={isIsometric ? 30 : 2}
            maxDistance={isIsometric ? 30 : 20}
            enablePan={false}
            enableRotate={!isIsometric}
            enableZoom={!isIsometric}
          />
        </Canvas>

        {/* HUD / Controls Overlay */}
        <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 pointer-events-auto">
          {/* Player Vitals */}
          <div className="px-4 py-2 bg-neutral-900/90 backdrop-blur-md border border-neutral-700/80 rounded-lg shadow-xl flex flex-col gap-2 w-48">
            <div>
              <div className="flex justify-between items-center text-xs font-bold tracking-wider mb-1">
                <span className="text-red-400">HP</span>
                <span className="font-mono text-neutral-200">
                  {saveData.playerStats.hp} / {saveData.playerStats.max_hp}
                </span>
              </div>
              <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden border border-neutral-800">
                <div
                  className="h-full bg-red-500 transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, (saveData.playerStats.hp / saveData.playerStats.max_hp) * 100))}%`,
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center text-xs font-bold tracking-wider mb-1">
                <span className="text-blue-400">MP</span>
                <span className="font-mono text-neutral-200">
                  {saveData.playerStats.mp ?? 10} /{" "}
                  {saveData.playerStats.max_mp ?? 10}
                </span>
              </div>
              <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden border border-neutral-800">
                <div
                  className="h-full bg-blue-500 transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, ((saveData.playerStats.mp ?? 10) / (saveData.playerStats.max_mp ?? 10)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="absolute top-4 right-4 z-20 flex flex-col items-end gap-2 text-sm pointer-events-auto">
          <button
            onClick={() => setIsIsometric(!isIsometric)}
            className="px-3 py-2 bg-neutral-900/90 backdrop-blur-md border border-neutral-700 hover:bg-neutral-800 text-neutral-200 rounded shadow-lg transition-all flex items-center gap-2"
          >
            <span>{isIsometric ? "Persp Cam" : "Iso Cam"}</span>
          </button>
          <button
            onClick={() => setShowInventory(true)}
            className="px-3 py-2 bg-neutral-900/90 backdrop-blur-md border border-neutral-700 hover:bg-neutral-800 text-neutral-200 rounded shadow-lg transition-all flex items-center gap-2"
          >
            <Briefcase className="w-4 h-4" />
            <span>Inventory</span>
          </button>
          <button
            onClick={() => setShowSkills(true)}
            className="px-3 py-2 bg-indigo-900/90 backdrop-blur-md border border-indigo-700 hover:bg-indigo-800 text-indigo-100 rounded shadow-lg transition-all flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Spells</span>
          </button>
          {targetingSkillId && (
            <div className="mt-4 flex flex-col gap-2">
              <button
                onClick={() => setTargetingSkillId(null)}
                className="px-3 py-2 bg-red-900/90 backdrop-blur-md border border-red-700 hover:bg-red-800 text-red-100 rounded shadow-lg transition-all flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                <span>Cancel Targeting</span>
              </button>
              {hoveredCell && (
                <button
                  onClick={() =>
                    handleCellClick(hoveredCell[0], hoveredCell[1])
                  }
                  className="px-4 py-3 bg-amber-600/90 backdrop-blur-md border border-amber-500 hover:bg-amber-500 text-amber-50 rounded shadow-lg transition-all flex items-center gap-2 font-bold animate-pulse"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Confirm Cast</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="absolute bottom-4 left-4 right-4 pointer-events-none flex flex-col items-start justify-end gap-2 max-h-[50%] overflow-hidden z-10 p-2">
          {logMessages.slice(-5).map((msg, i, arr) => {
            const age = arr.length - 1 - i;
            return (
              <div
                key={i}
                className="bg-neutral-900/90 backdrop-blur-md border border-neutral-800/50 text-neutral-200 text-sm py-1.5 px-3 rounded shadow-lg pointer-events-auto transition-all animate-in fade-in slide-in-from-left-4"
                style={{ opacity: Math.max(0.2, 1 - age * 0.25) }}
              >
                {msg}
              </div>
            );
          })}
        </div>
      </div>

      {/* Game Over Overlay */}
      {saveData &&
        saveData.playerStats.hp !== undefined &&
        saveData.playerStats.hp <= 0 && (
          <div className="absolute inset-0 bg-red-950/80 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4">
            <h1 className="text-6xl font-bold font-serif text-red-500 mb-4 tracking-widest drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">
              YOU DIED
            </h1>
            <p className="text-red-200/60 mb-8 max-w-sm text-center">
              Your journey has come to an end. The darkness reclaims you.
            </p>
            <button
              onClick={() => resetRun()}
              className="px-8 py-3 bg-red-900 hover:bg-red-800 text-red-100 rounded shadow-[0_0_15px_rgba(153,27,27,0.5)] font-bold tracking-widest hover:scale-105 transition-all"
            >
              AWAKEN
            </button>
          </div>
        )}

      {/* Inventory Dialog Overlay */}
      {showInventory && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-700 w-full max-w-md rounded-xl shadow-2xl flex flex-col max-h-[80vh]">
            <div className="px-4 py-3 border-b border-neutral-800 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <h2 className="font-bold text-white flex items-center gap-2">
                  <Briefcase className="w-5 h-5" />
                  Inventory
                </h2>
                <div className="text-amber-400 font-mono text-sm px-2 py-0.5 bg-amber-500/10 rounded flex items-center gap-1.5 border border-amber-500/20">
                  🪙 {saveData.money || 0}
                </div>
              </div>
              <button
                onClick={() => setShowInventory(false)}
                className="text-neutral-400 hover:text-white transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {(saveData.inventory || [])
                .filter((i) => i.count > 0)
                .map((invItem) => {
                  const itemDef = gamePackage.items.find(
                    (i) => i.id === invItem.id,
                  );
                  if (!itemDef) return null;
                  return (
                    <div
                      key={invItem.id}
                      className="bg-neutral-800/50 border border-neutral-800 rounded-lg p-3 flex gap-4 items-center"
                    >
                      <div className="text-3xl bg-neutral-950 w-12 h-12 rounded flex items-center justify-center shrink-0 border border-neutral-800">
                        {itemDef.icon || "📦"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="font-semibold text-white truncate text-sm">
                            {itemDef.display_name}
                          </h3>
                          <span className="bg-neutral-950 text-neutral-300 font-mono text-xs px-2 py-0.5 rounded border border-neutral-700">
                            x{invItem.count}
                          </span>
                        </div>
                        {itemDef.description && (
                          <p className="text-xs text-neutral-500 mt-1 line-clamp-2">
                            {itemDef.description}
                          </p>
                        )}
                        {itemDef.category === "consumable" && (
                          <button
                            className="mt-2 text-xs bg-indigo-500 hover:bg-indigo-600 text-white px-3 py-1 rounded transition-colors"
                            onClick={() => {
                              const effects = itemDef.effects;
                              let used = false;
                              if (effects?.heal) {
                                usePlayStore
                                  .getState()
                                  .updatePlayerHp(effects.heal);
                                addLog(
                                  `Used ${itemDef.display_name}. Restored ${effects.heal} HP.`,
                                );
                                used = true;
                              }
                              if (effects?.mp_restore) {
                                usePlayStore
                                  .getState()
                                  .updatePlayerMp(effects.mp_restore);
                                addLog(
                                  `Used ${itemDef.display_name}. Restored ${effects.mp_restore} \MP.`,
                                );
                                used = true;
                              }
                              if (effects?.energy_restore) {
                                const pss =
                                  usePlayStore.getState().saveData?.playerStats;
                                if (pss) {
                                  usePlayStore.getState().updatePlayerStats({
                                    energy:
                                      (pss.energy || 0) +
                                      effects.energy_restore,
                                  });
                                  addLog(
                                    `Used ${itemDef.display_name}. Restored energy.`,
                                  );
                                  used = true;
                                }
                              }
                              if (
                                effects?.max_hp_bonus ||
                                effects?.attack_bonus ||
                                effects?.defense_bonus ||
                                effects?.speed_bonus
                              ) {
                                const pss =
                                  usePlayStore.getState().saveData?.playerStats;
                                if (pss) {
                                  usePlayStore.getState().updatePlayerStats({
                                    max_hp:
                                      (pss.max_hp || 10) +
                                      (effects.max_hp_bonus || 0),
                                    attack:
                                      (pss.attack || 2) +
                                      (effects.attack_bonus || 0),
                                    defense:
                                      (pss.defense || 1) +
                                      (effects.defense_bonus || 0),
                                    speed:
                                      (pss.speed || 10) +
                                      (effects.speed_bonus || 0),
                                  });
                                  if (effects.max_hp_bonus) {
                                    usePlayStore
                                      .getState()
                                      .updatePlayerHp(effects.max_hp_bonus);
                                  }
                                  addLog(
                                    `Used ${itemDef.display_name}. Gained stats!`,
                                  );
                                  used = true;
                                }
                              }
                              if (!used) {
                                addLog(
                                  `Used ${itemDef.display_name}. Nothing happened.`,
                                );
                              }
                              usePlayStore.getState().removeItem(invItem.id, 1);
                            }}
                          >
                            Use
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              {(saveData.inventory || []).filter((i) => i.count > 0).length ===
                0 && (
                <div className="p-8 text-center text-neutral-500 text-sm">
                  Your inventory is empty.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Spells Dialog Overlay */}
      {showSkills && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-indigo-700/50 w-full max-w-md rounded-xl flex flex-col max-h-[80vh]">
            <div className="px-4 py-3 border-b border-neutral-800 flex justify-between items-center bg-indigo-950/20">
              <div className="flex items-center gap-4">
                <h2 className="font-bold text-indigo-200 flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  Spells & Abilities
                </h2>
              </div>
              <button
                onClick={() => setShowSkills(false)}
                className="text-neutral-400 hover:text-white transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {gamePackage.abilities.map((skill) => {
                return (
                  <div
                    key={skill.id}
                    className="bg-neutral-800/50 border border-neutral-800/80 rounded-lg p-3 flex flex-col gap-2 relative"
                  >
                    <div className="flex justify-between items-start">
                      <h3 className="font-semibold text-indigo-100">
                        {skill.display_name}
                      </h3>
                      <div className="flex gap-2 text-xs font-mono">
                        <span className="text-amber-400">
                          AP: {skill.ap_cost}
                        </span>
                        {skill.mp_cost > 0 && (
                          <span className="text-blue-400">
                            MP: {skill.mp_cost}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-neutral-400">
                      {skill.description}
                    </p>
                    <div className="flex gap-2 text-[10px] text-neutral-500 uppercase tracking-wider mt-1">
                      <span className="px-1.5 py-0.5 bg-neutral-900 rounded border border-neutral-700/50">
                        Target: {skill.targeting}
                      </span>
                      <span className="px-1.5 py-0.5 bg-neutral-900 rounded border border-neutral-700/50">
                        Range: {skill.range}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 bg-neutral-900 rounded border border-neutral-700/50 ${skill.element === "none" ? "" : "text-" + skill.element + "-400"}`}
                      >
                        El: {skill.element}
                      </span>
                    </div>
                    <button
                      className="mt-2 text-xs bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded transition-colors w-full flex items-center justify-center gap-2 font-bold"
                      onClick={() => {
                        setShowSkills(false);
                        setTargetingSkillId(skill.id);
                        addLog(
                          `Preparing to cast ${skill.display_name}. Click to target.`,
                        );
                      }}
                    >
                      <Hand className="w-3.5 h-3.5" />
                      Cast
                    </button>
                  </div>
                );
              })}
              {gamePackage.abilities.length === 0 && (
                <div className="p-8 text-center text-neutral-500 text-sm">
                  You know no spells.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile-Friendly D-Pad / Controls */}
      <div
        className={`shrink-0 transition-all duration-300 ${activeShopId || activeDocumentId || activeDialogueId ? "h-[22rem] z-30" : "h-48"} bg-neutral-900 border-t border-neutral-800 p-4 flex flex-col justify-center items-center pb-[env(safe-area-inset-bottom)] relative overflow-visible`}
      >
        {activeShopId ? (
          (() => {
            const shop = gamePackage.shops?.find((s) => s.id === activeShopId);
            if (!shop) {
              return (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-neutral-500">Shop not found.</p>
                  <button
                    onClick={closeShop}
                    className="px-4 py-2 bg-neutral-800 rounded"
                  >
                    Close
                  </button>
                </div>
              );
            }
            return (
              <div className="w-full h-full flex flex-col bg-neutral-900 border border-neutral-700/50 rounded-xl overflow-hidden shadow-2xl relative z-20">
                <div className="px-6 py-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-950">
                  <h3 className="font-bold text-neutral-100 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-amber-500" />
                    {shop.display_name}
                  </h3>
                  <div className="flex items-center gap-4">
                    <div className="text-amber-400 font-mono text-sm px-3 py-1 bg-amber-500/10 rounded flex items-center gap-1.5">
                      🪙 {saveData.money || 0}
                    </div>
                    <button
                      onClick={closeShop}
                      className="p-1 hover:bg-neutral-800 rounded text-neutral-500 hover:text-neutral-100 transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>
                <div className="p-4 flex-1 overflow-y-auto">
                  {shop.items.length === 0 ? (
                    <p className="text-neutral-500 text-center py-8">
                      This shop has no items.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {shop.items.map((item, idx) => {
                        const itemDef = gamePackage.items?.find(
                          (i) => i.id === item.item_id,
                        );
                        if (!itemDef) return null;
                        const canAfford = (saveData.money || 0) >= item.price;

                        return (
                          <div
                            key={idx}
                            className="flex justify-between items-center p-3 bg-neutral-800/50 rounded border border-neutral-800"
                          >
                            <div>
                              <div className="font-medium text-neutral-200">
                                {itemDef.display_name}
                              </div>
                              <div className="text-xs text-neutral-500">
                                {itemDef.description}
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div
                                className={`font-mono text-sm ${canAfford ? "text-amber-400" : "text-neutral-500"}`}
                              >
                                {item.price} 🪙
                              </div>
                              <button
                                disabled={!canAfford}
                                onClick={() => {
                                  if (canAfford) {
                                    updateMoney(-item.price);
                                    usePlayStore
                                      .getState()
                                      .giveItem(item.item_id, 1);
                                    addLog(`Bought ${itemDef.display_name}.`);
                                  }
                                }}
                                className="px-3 py-1.5 bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 disabled:opacity-50 disabled:bg-neutral-800 disabled:text-neutral-500 rounded text-sm font-medium transition-colors"
                              >
                                Buy
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        ) : activeDocumentId ? (
          (() => {
            const document = gamePackage.documents?.find(
              (d) => d.id === activeDocumentId,
            );
            if (!document) {
              return (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-neutral-500">Document not found.</p>
                  <button
                    onClick={() => setActiveDocumentId(null)}
                    className="px-4 py-2 bg-neutral-800 rounded"
                  >
                    Close
                  </button>
                </div>
              );
            }
            return (
              <div className="w-full max-w-2xl h-full flex flex-col bg-amber-50 border border-amber-200/50 rounded-xl overflow-hidden shadow-2xl relative z-20 text-neutral-900">
                <div className="px-6 py-4 border-b border-amber-200/50 flex justify-between items-center bg-amber-100/50 mt-1">
                  <h3 className="font-serif font-bold text-xl">
                    {document.display_name}
                  </h3>
                  <button
                    onClick={() => setActiveDocumentId(null)}
                    className="p-1 hover:bg-amber-200/50 rounded text-neutral-500 hover:text-neutral-900 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="p-6 flex-1 overflow-y-auto font-serif prose prose-sm prose-amber whitespace-pre-wrap">
                  {document.content}
                </div>
              </div>
            );
          })()
        ) : activeDialogueId && activeDialogueNodeId ? (
          (() => {
            const dialogue = gamePackage.dialogue.find(
              (d) => d.id === activeDialogueId,
            );
            const node = dialogue?.nodes.find(
              (n) => n.id === activeDialogueNodeId,
            );
            if (!node) {
              return (
                <div className="flex flex-col items-center gap-2">
                  <p className="text-neutral-500">Conversation ended.</p>
                  <button
                    onClick={endDialogue}
                    className="px-4 py-2 bg-neutral-800 rounded"
                  >
                    Close
                  </button>
                </div>
              );
            }
            return (
              <div className="w-full max-w-2xl h-full flex flex-col bg-neutral-900 border border-neutral-700/50 rounded-xl overflow-hidden shadow-2xl relative z-20">
                <div className="px-4 py-2 bg-neutral-800 border-b border-neutral-700">
                  <h3 className="font-semibold text-neutral-200">
                    {node.speaker}
                  </h3>
                </div>
                <div className="p-4 flex-1 overflow-y-auto">
                  <p className="text-neutral-300 text-sm leading-relaxed">
                    {node.text}
                  </p>
                </div>
                <div className="p-2 border-t border-neutral-800 bg-neutral-900 flex flex-col gap-1.5 shrink-0 max-h-32 overflow-y-auto overflow-x-hidden">
                  {node.options
                    .filter((opt) => {
                      if (opt.required_quest && opt.required_quest_state) {
                        return (
                          saveData.quests[opt.required_quest] ===
                          opt.required_quest_state
                        );
                      }
                      return true;
                    })
                    .map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          if (opt.trigger_quest && opt.trigger_quest_state) {
                            setQuestState(
                              opt.trigger_quest,
                              opt.trigger_quest_state,
                            );
                            // Also show a toast in log
                            const questName =
                              gamePackage.quests.find(
                                (q) => q.id === opt.trigger_quest,
                              )?.display_name || opt.trigger_quest;
                            addLog(
                              `Quest Updated: ${questName} -> ${opt.trigger_quest_state}`,
                            );
                          }
                          advanceDialogue(opt.next_node_id);
                          if (!opt.next_node_id && opt.trigger_cutscene) {
                            const cutscene = gamePackage.cutscenes.find(
                              (c) => c.id === opt.trigger_cutscene,
                            );
                            if (cutscene) setActiveCutscene(cutscene);
                          }
                        }}
                        className="w-full text-left px-3 py-2 bg-neutral-800/50 hover:bg-neutral-700 rounded text-sm text-neutral-300 transition-colors"
                      >
                        {opt.text}
                      </button>
                    ))}
                  {node.options.filter((opt) => {
                    if (opt.required_quest && opt.required_quest_state)
                      return (
                        saveData.quests[opt.required_quest] ===
                        opt.required_quest_state
                      );
                    return true;
                  }).length === 0 && (
                    <button
                      onClick={endDialogue}
                      className="w-full text-center px-3 py-2 bg-neutral-800/50 hover:bg-neutral-700 rounded text-sm text-neutral-300 transition-colors italic"
                    >
                      (Close)
                    </button>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          <div className="flex flex-col w-full max-w-sm mx-auto items-center">
            <div className="flex justify-between items-center w-full mb-3 px-6">
              <span className="text-xs text-neutral-500 font-bold tracking-widest uppercase">
                Energy Mode
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-emerald-400">
                  {saveData.playerStats.energy || 0}
                </span>
                <span className="text-xs text-emerald-600 font-bold tracking-tighter">
                  AP
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 place-items-center relative">
              <button
                className="w-16 h-16 bg-neutral-800 hover:bg-neutral-700 rounded-xl flex items-center justify-center active:scale-95 transition-transform select-none shadow-lg outline-none border border-neutral-700/50 text-neutral-400 hover:text-white"
                onPointerDown={() => simulateKey("z", true)}
                onPointerUp={() => simulateKey("z", false)}
                onContextMenu={(e) => e.preventDefault()}
                onPointerLeave={() => simulateKey("z", false)}
                title="Wait (Pass Turn)"
              >
                <Clock className="w-7 h-7" />
              </button>

              <button
                className="w-16 h-16 bg-neutral-800 hover:bg-neutral-700 rounded-xl flex items-center justify-center active:scale-95 transition-transform select-none shadow-lg outline-none border border-neutral-700/50 text-neutral-200 hover:text-white"
                onPointerDown={() => simulateKey("arrowup", true)}
                onPointerUp={() => simulateKey("arrowup", false)}
                onContextMenu={(e) => e.preventDefault()}
                onPointerLeave={() => simulateKey("arrowup", false)}
                title="Move North"
              >
                <ChevronUp className="w-10 h-10" />
              </button>

              <button
                className="w-16 h-16 bg-neutral-700 hover:bg-neutral-600 rounded-xl flex items-center justify-center active:scale-95 transition-transform select-none shadow-lg outline-none border border-neutral-600/50 text-amber-500 hover:text-amber-400"
                onClick={handleAct}
                title="Interact / Act"
              >
                <Hand className="w-7 h-7" />
              </button>

              <button
                className="w-16 h-16 bg-neutral-800 hover:bg-neutral-700 rounded-xl flex items-center justify-center active:scale-95 transition-transform select-none shadow-lg outline-none border border-neutral-700/50 text-neutral-200 hover:text-white"
                onPointerDown={() => simulateKey("arrowleft", true)}
                onPointerUp={() => simulateKey("arrowleft", false)}
                onPointerLeave={() => simulateKey("arrowleft", false)}
                onContextMenu={(e) => e.preventDefault()}
                title="Move West"
              >
                <ChevronLeft className="w-10 h-10" />
              </button>

              <div className="w-16 h-16 flex items-center justify-center pointer-events-none">
                <div className="w-4 h-4 rounded-full bg-neutral-800 border border-neutral-700/50" />
              </div>

              <button
                className="w-16 h-16 bg-neutral-800 hover:bg-neutral-700 rounded-xl flex items-center justify-center active:scale-95 transition-transform select-none shadow-lg outline-none border border-neutral-700/50 text-neutral-200 hover:text-white"
                onPointerDown={() => simulateKey("arrowright", true)}
                onPointerUp={() => simulateKey("arrowright", false)}
                onPointerLeave={() => simulateKey("arrowright", false)}
                onContextMenu={(e) => e.preventDefault()}
                title="Move East"
              >
                <ChevronRight className="w-10 h-10" />
              </button>

              <div />

              <button
                className="w-16 h-16 bg-neutral-800 hover:bg-neutral-700 rounded-xl flex items-center justify-center active:scale-95 transition-transform select-none shadow-lg outline-none border border-neutral-700/50 text-neutral-200 hover:text-white"
                onPointerDown={() => simulateKey("arrowdown", true)}
                onPointerUp={() => simulateKey("arrowdown", false)}
                onPointerLeave={() => simulateKey("arrowdown", false)}
                onContextMenu={(e) => e.preventDefault()}
                title="Move South"
              >
                <ChevronDown className="w-10 h-10" />
              </button>

              <div />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
