import { CellData, ObjectPlacementData } from "./game";

export const generateTownCells = (): {
  cells: CellData[];
  custom_object_placements: ObjectPlacementData[];
} => {
  const cells: CellData[] = [];
  const custom_object_placements: ObjectPlacementData[] = [];
  const w = 80;
  const h = 80;

  const minX = -Math.floor(w / 2);
  const maxX = Math.floor((w - 1) / 2);
  const minZ = -Math.floor(h / 2);
  const maxZ = Math.floor((h - 1) / 2);

  // Generate Base Ground
  for (let x = minX; x <= maxX; x++) {
    for (let z = minZ; z <= maxZ; z++) {
      let isPath = Math.abs(x) <= 2; // main road
      let isCrossPath = Math.abs(z) <= 1 && Math.abs(x) < 20;

      let inAldrics = x >= -8 && x <= -2 && z >= -8 && z <= -2;
      let inNessas = x >= 4 && x <= 8 && z >= -8 && z <= -4;
      let inCordon = x >= -3 && x <= 3 && z >= 13 && z <= 18;
      let inGate = x >= -4 && x <= 4 && z >= -20 && z <= -16;

      // Add river
      let isRiver = x >= -15 && x <= -12;
      let walk = true;

      let baseObj = isRiver
        ? "obj_water"
        : isPath || isCrossPath || inAldrics || inNessas || inCordon || inGate
          ? "obj_floor_stone"
          : "obj_floor_dirt";

      if (isRiver) walk = false;

      if (
        !isPath &&
        !isCrossPath &&
        !inAldrics &&
        !inNessas &&
        !inCordon &&
        !inGate &&
        !isRiver
      ) {
        const rand = Math.random();
        if (rand < 0.05) {
          custom_object_placements.push({
            object_id: "obj_tree",
            cell: [x, z],
            facing: [0, 1],
          });
          walk = false;
        } else if (rand < 0.08) {
          custom_object_placements.push({
            object_id: "obj_dead_tree",
            cell: [x, z],
            facing: [
              Math.random() > 0.5 ? 1 : -1,
              Math.random() > 0.5 ? 1 : -1,
            ],
          });
          walk = false;
        } else if (rand < 0.15) {
          custom_object_placements.push({
            object_id: "obj_grass_tuft",
            cell: [x, z],
            facing: [0, 1],
          });
        }
      }

      cells.push({
        x,
        y: 0,
        z,
        active: true,
        walkable: walk,
        blocks_los: !walk,
        height: 0,
        visual_height: 0,
        terrain: baseObj === "obj_floor_stone" ? "stone" : "grass",
        surface_tag: "none",
        object_id: baseObj,
      });
    }
  }

  // Aldric's Office / Church building (x: -8 to -4, z: -8 to -4)
  for (let x = -8; x <= -2; x++) {
    for (let z = -8; z <= -2; z++) {
      let c = cells.find((c) => c.x === x && c.z === z && c.y === 0);
      if (c) {
        if (x === -2 && z === -5) {
          // door
          c.walkable = true;
          c.blocks_los = false;
          c.object_id = "obj_floor_wood";
          c.visual_height = 0;
        } else if (x === -8 || x === -2 || z === -8 || z === -2) {
          c.walkable = false;
          c.blocks_los = true;
          c.visual_height = 4; // wall
          c.object_id = "obj_wall_brick";
        } else {
          // interior floor
          c.walkable = true;
          c.blocks_los = false;
          c.visual_height = 0;
          c.object_id = "obj_floor_wood";
        }
      }
    }
  }

  // Populate Church Office
  custom_object_placements.push({
    object_id: "obj_table",
    cell: [-5, -6],
    facing: [0, 1],
  });
  custom_object_placements.push({
    object_id: "obj_podium",
    cell: [-5, -4],
    facing: [0, 1],
  });
  cells.find((c) => c.x === -5 && c.z === -4 && c.y === 0)!.walkable = false;
  cells.find((c) => c.x === -5 && c.z === -6 && c.y === 0)!.walkable = false;

  // Nessa's Prison (x: 4 to 8, z: -8 to -4)
  for (let x = 4; x <= 8; x++) {
    for (let z = -8; z <= -4; z++) {
      let c = cells.find((c) => c.x === x && c.z === z && c.y === 0);
      if (c) {
        if (x === 4 && z === -6) {
          // door
          c.walkable = true;
          c.blocks_los = false;
          c.object_id = "obj_floor_stone";
          c.visual_height = 0;
        } else if (x === 4 || x === 8 || z === -8 || z === -4) {
          c.walkable = false;
          c.blocks_los = true;
          c.visual_height = 4; // wall
          c.object_id = "obj_wall_brick";
        } else {
          // interior
          c.walkable = true;
          c.object_id = "obj_floor_stone";
        }
      }
    }
  }

  // Populate Prison
  custom_object_placements.push({
    object_id: "obj_chest",
    cell: [7, -7],
    facing: [0, 1],
  });
  cells.find((c) => c.x === 7 && c.z === -7 && c.y === 0)!.walkable = false;

  // Add the town well
  custom_object_placements.push({
    object_id: "obj_well",
    cell: [-5, 4],
    facing: [0, 1],
  });
  let wellCell = cells.find((c) => c.x === -5 && c.z === 4 && c.y === 0);
  if (wellCell) wellCell.walkable = false;

  // Add lantern posts
  for (let zOffset = -12; zOffset <= 12; zOffset += 4) {
    if (!(zOffset >= -8 && zOffset <= -2)) {
      custom_object_placements.push({
        object_id: "obj_lantern_post",
        cell: [-3, zOffset],
        facing: [1, 0],
      });
      let cp1 = cells.find((c) => c.x === -3 && c.z === zOffset && c.y === 0);
      if (cp1) cp1.walkable = false;
    }

    custom_object_placements.push({
      object_id: "obj_lantern_post",
      cell: [3, zOffset],
      facing: [-1, 0],
    });
    let cp2 = cells.find((c) => c.x === 3 && c.z === zOffset && c.y === 0);
    if (cp2) cp2.walkable = false;
  }

  // Mouthstone Exile Gate (North edge: z = -18, x = -2 to 2)
  for (let z = -16; z <= -14; z++) {
    custom_object_placements.push({
      object_id: "obj_fence_stone",
      cell: [-3, z],
      facing: [1, 0],
    });
    let fc1 = cells.find((c) => c.x === -3 && c.z === z && c.y === 0);
    if (fc1) fc1.walkable = false;

    custom_object_placements.push({
      object_id: "obj_fence_stone",
      cell: [3, z],
      facing: [-1, 0],
    });
    let fc2 = cells.find((c) => c.x === 3 && c.z === z && c.y === 0);
    if (fc2) fc2.walkable = false;
  }

  for (let x = -3; x <= 3; x++) {
    for (let z = -19; z <= -17; z++) {
      let c = cells.find((c) => c.x === x && c.z === z && c.y === 0);
      if (c) {
        if (Math.abs(x) <= 1) {
          // Leave the central ritual pad open; the multi-tile model supplies collision.
          c.walkable = true;
          c.blocks_los = false;
          c.object_id = "obj_floor_stone";
          c.visual_height = 0;
        } else {
          c.walkable = false;
          c.blocks_los = true;
          c.object_id = "obj_wall_brick";
          c.visual_height = 8; // tall monolithic structure
        }
      }
    }
  }

  custom_object_placements.push({
    object_id: "obj_mouthstone_gate",
    cell: [0, -18],
    facing: [0, 1],
    dialogue_id: "dia_mouthstone",
  });

  // The Bleeding Witness Statue Cordon (South edge: z = 15, x = -2 to 2)
  for (let x = -2; x <= 2; x++) {
    for (let z = 14; z <= 17; z++) {
      let c = cells.find((c) => c.x === x && c.z === z && c.y === 0);
      if (c) {
        if (
          (x === -2 || x === 2 || z === 14 || z === 17) &&
          !(x === 0 && z === 14)
        ) {
          c.walkable = false;
          c.blocks_los = false;
          c.object_id = "obj_floor_stone";

          let facing: [number, number] = [0, 1];
          if (x === -2) facing = [1, 0];
          else if (x === 2) facing = [-1, 0];
          else if (z === 17) facing = [0, -1];

          custom_object_placements.push({
            object_id: "obj_pew",
            cell: [x, z],
            facing,
          });
        } else {
          c.object_id = "obj_floor_stone";
        }
      }
    }
  }

  // The actual statue. Collision and interaction come from the multi-tile model.
  custom_object_placements.push({
    object_id: "obj_bleeding_witness",
    cell: [0, 15],
    facing: [0, -1],
    dialogue_id: "dia_statue",
  });
  let statueCell = cells.find((c) => c.x === 0 && c.z === 15 && c.y === 0);
  if (statueCell) {
    statueCell.walkable = true;
    statueCell.blocks_los = false;
  }

  // Add roofs
  // Add roof to Aldric's Office (y=2)
  for (let x = -8; x <= -2; x++) {
    for (let z = -8; z <= -2; z++) {
      cells.push({
        x,
        y: 2,
        z,
        active: true,
        walkable: false,
        blocks_los: true,
        height: 0,
        visual_height: 0,
        terrain: "wood",
        surface_tag: "none",
        object_id: "obj_floor_stone",
      });
    }
  }

  // Add roof to Nessa's Prison (y=2)
  for (let x = 4; x <= 8; x++) {
    for (let z = -8; z <= -4; z++) {
      cells.push({
        x,
        y: 2,
        z,
        active: true,
        walkable: false,
        blocks_los: true,
        height: 0,
        visual_height: 0,
        terrain: "stone",
        surface_tag: "none",
        object_id: "obj_floor_stone",
      });
    }
  }

  return { cells, custom_object_placements };
};
