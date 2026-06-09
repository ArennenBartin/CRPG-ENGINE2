import { z } from "zod";
import { objectLibraryPresets, spriteLibraryPresets } from "./presets";
import { generateTownCells } from "./town_gen";

export const GameMetadataSchema = z.object({
  title: z.string(),
  version: z.string(),
  start_map_id: z.string(),
  start_spawn_id: z.string(),
});

export const CellSchema = z.object({
  x: z.number(),
  y: z.number().default(0),
  z: z.number(),
  active: z.boolean(),
  walkable: z.boolean(),
  blocks_los: z.boolean(),
  height: z.number(),
  visual_height: z.number(),
  terrain: z.string().optional(),
  object_id: z.string().optional(),
  region_id: z.string().optional(),
  room_id: z.string().optional(),
  tag: z.string().optional(),
  hazard: z.string().optional(),
  infection: z.string().optional(),
  portal_id: z.string().optional(),
  surface_tag: z
    .enum(["none", "water", "oil", "blood", "poison", "firehazard", "ice"])
    .default("none"),
});

export const ObjectPlacementSchema = z.object({
  object_id: z.string(),
  cell: z.tuple([z.number(), z.number()]),
  facing: z.tuple([z.number(), z.number()]),
  dialogue_id: z.string().optional(),
});

export const SkillSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  description: z.string().optional(),
  ap_cost: z.number().default(1000),
  mp_cost: z.number().default(0),
  element: z
    .enum(["none", "fire", "shock", "water", "cold", "poison", "physical"])
    .default("none"),
  targeting: z
    .enum(["single", "line", "cone", "cross", "block"])
    .default("single"),
  range: z.number().default(1),
  payloads: z
    .array(
      z.object({
        type: z.enum(["damage", "heal", "status", "summon"]),
        value: z.number().optional(), // e.g., damage/heal amount or duration
        target_tags: z.array(z.string()).optional(), // filter payload to certain surface tags
        status_effect: z.string().optional(),
        entity_id: z.string().optional(), // for summons
      }),
    )
    .default([]),
});

export const EntitySchema = z.object({
  id: z.string(),
  display_name: z.string(),
  sprite_id: z.string().optional(),
  dialogue_id: z.string().optional(),
  is_npc: z.boolean().default(false),
  max_hp: z.number().default(10),
  max_mp: z.number().default(0),
  attack: z.number().default(2),
  defense: z.number().default(1),
  speed: z.number().default(10),
});

export const EntityPlacementSchema = z.object({
  entity_id: z.string(),
  cell: z.tuple([z.number(), z.number()]),
});

export const ItemSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  description: z.string().optional(),
  icon: z.string().optional(), // Emoji, string, or sprite ID
  category: z
    .enum(["consumable", "weapon", "armor", "key"])
    .default("consumable"),
  effects: z
    .object({
      heal: z.number().optional(),
      mp_restore: z.number().optional(),
      energy_restore: z.number().optional(),
      max_hp_bonus: z.number().optional(),
      damage: z.number().optional(),
      attack_bonus: z.number().optional(),
      defense_bonus: z.number().optional(),
      speed_bonus: z.number().optional(),
    })
    .optional(),
});

export const EventActionSchema = z.object({
  type: z.enum([
    "move_player",
    "move_entity",
    "show_dialogue",
    "set_switch",
    "wait",
    "teleport_player",
    "play_sound",
    "start_combat",
    "give_item",
    "remove_item",
    "set_player_sprite",
    "read_document",
    "heal_player",
    "open_shop",
    "give_currency",
    "remove_currency",
    "custom",
  ]),
  entity_id: z.string().optional(),
  cell: z.tuple([z.number(), z.number()]).optional(),
  facing: z.tuple([z.number(), z.number()]).optional(),
  dialogue_id: z.string().optional(),
  node_id: z.string().optional(),
  switch_id: z.string().optional(),
  switch_value: z.boolean().optional(),
  duration: z.number().optional(),
  map_id: z.string().optional(), // for teleport
  item_id: z.string().optional(), // for give/remove
  amount: z.number().optional(), // for items, currency, or heal amount
  sprite_id: z.string().optional(), // for set_player_sprite
  document_id: z.string().optional(), // for read_document
  shop_id: z.string().optional(), // for open_shop
});

export const CutsceneSchema = z.object({
  id: z.string(),
  display_name: z.string().optional(),
  is_blocking: z.boolean().default(true),
  actions: z.array(EventActionSchema).default([]),
});

export const TriggerSchema = z.object({
  id: z.string(),
  cell: z.tuple([z.number(), z.number()]).optional(),
  type: z.enum(["step", "interact", "on_load", "switch_change"]),
  conditions: z
    .array(
      z.object({
        switch_id: z.string(),
        expected_value: z.boolean(),
      }),
    )
    .default([]),
  cutscene_id: z.string(),
  once: z.boolean().default(false),
});

export const MapDataSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  width: z.number(),
  height: z.number(),
  spawns: z.array(
    z.object({
      id: z.string(),
      cell: z.tuple([z.number(), z.number()]),
      facing: z.tuple([z.number(), z.number()]),
    }),
  ),
  cells: z.array(CellSchema).default([]),
  props: z.array(z.any()).default([]),
  custom_object_placements: z.array(ObjectPlacementSchema).default([]),
  entity_placements: z.array(EntityPlacementSchema).default([]),
  triggers: z.array(TriggerSchema).default([]),
  exits: z.array(z.any()).default([]),
});

export const ObjectPartSchema = z.object({
  shape: z.enum([
    "box",
    "slab",
    "cylinder",
    "cone",
    "sphere",
    "arch",
    "column",
    "stair",
    "plane",
    "rib",
    "ring",
  ]),
  name: z.string(),
  position: z.tuple([z.number(), z.number(), z.number()]),
  rotation: z.tuple([z.number(), z.number(), z.number()]),
  size: z.tuple([z.number(), z.number(), z.number()]),
  segments: z.number().optional(),
  material: z.string().optional(),
});

export const ObjectMeshFaceSchema = z.object({
  name: z.string().optional(),
  vertices: z.array(z.number()).min(3),
  material: z.string().optional(),
  normal: z.tuple([z.number(), z.number(), z.number()]).optional(),
  group: z.string().optional(),
});

export const ObjectMeshSchema = z.object({
  vertices: z.array(z.tuple([z.number(), z.number(), z.number()])).default([]),
  faces: z.array(ObjectMeshFaceSchema).default([]),
  material_slots: z.array(z.string()).default([]),
  groups: z.array(z.string()).default([]),
});

export const ObjectMaterialSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  color: z.string().default("#A3BE8C"),
  emissive: z.string().default("#000000"),
  emissive_intensity: z.number().default(0),
  opacity: z.number().default(1),
  transparent: z.boolean().default(false),
  roughness: z.number().default(0.7),
  metalness: z.number().default(0.02),
});

export const ObjectDecalSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  kind: z
    .enum(["blood", "crack", "marble_vein", "inscription", "grid_glow", "custom"])
    .default("crack"),
  position: z.tuple([z.number(), z.number(), z.number()]).default([0, 0.02, 0]),
  rotation: z.tuple([z.number(), z.number(), z.number()]).default([-Math.PI / 2, 0, 0]),
  size: z.tuple([z.number(), z.number()]).default([0.5, 0.5]),
  color: z.string().default("#E5E9F0"),
  opacity: z.number().default(0.75),
  emissive: z.boolean().default(false),
  target_face: z.number().optional(),
});

export const ObjectReferenceImageSchema = z.object({
  id: z.string(),
  view: z.enum(["front", "side", "top"]),
  name: z.string(),
  data_url: z.string(),
  opacity: z.number().default(0.45),
  locked: z.boolean().default(true),
  visible: z.boolean().default(true),
  scale: z.number().default(1),
  offset: z.tuple([z.number(), z.number(), z.number()]).default([0, 0, 0]),
});

export const ObjectSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  category: z.string(),
  tags: z.array(z.string()).default([]),
  origin: z.string().default("center_floor"),
  bounds: z.tuple([z.number(), z.number(), z.number()]),
  materials: z.array(z.string()).default([]),
  material_settings: z.array(ObjectMaterialSchema).default([]),
  model_kind: z.enum(["parts", "mesh", "hybrid"]).default("parts"),
  parts: z.array(ObjectPartSchema).default([]),
  mesh: ObjectMeshSchema.optional(),
  decals: z.array(ObjectDecalSchema).default([]),
  reference_images: z.array(ObjectReferenceImageSchema).default([]),
  collision: z.object({
    profile: z
      .enum([
        "none",
        "single",
        "line",
        "rect",
        "custom_footprint",
        "walkable_support",
      ])
      .default("single"),
    footprint: z.array(z.tuple([z.number(), z.number()])).default([[0, 0]]),
  }),
});

export const SpriteSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  width: z.number().default(16),
  height: z.number().default(16),
  pixels: z.array(z.string()).default([]),
});

export const DialogueNodeSchema = z.object({
  id: z.string(),
  speaker: z.string(),
  text: z.string(),
  options: z
    .array(
      z.object({
        text: z.string(),
        next_node_id: z.string().optional(), // if undefined, ends dialogue
        required_quest: z.string().optional(),
        required_quest_state: z.string().optional(),
        trigger_quest: z.string().optional(),
        trigger_quest_state: z.string().optional(),
        trigger_cutscene: z.string().optional(),
      }),
    )
    .default([]),
});

export const DialogueSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  nodes: z.array(DialogueNodeSchema).default([]),
});

export const QuestObjectiveSchema = z.object({
  id: z.string(),
  description: z.string(),
  type: z.enum(["talk", "kill", "collect", "explore", "interact", "custom"]),
  target_id: z.string(),
  count: z.number().default(1),
});

export const QuestSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  description: z.string(),
  objectives: z.array(QuestObjectiveSchema).default([]),
});

export const DocumentSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  content: z.string(),
});

export const ShopItemSchema = z.object({
  item_id: z.string(),
  price: z.number(),
});

export const ShopSchema = z.object({
  id: z.string(),
  display_name: z.string(),
  items: z.array(ShopItemSchema).default([]),
});

export const GamePackageSchema = z.object({
  schema: z.literal("familiar_dark_game_package_v1"),
  metadata: GameMetadataSchema,
  settings: z.record(z.string(), z.any()).default({}),
  maps: z.array(MapDataSchema).default([]),
  object_library: z.array(ObjectSchema).default([]),
  sprite_library: z.array(SpriteSchema).default([]),
  entities: z.array(EntitySchema).default([]),
  dialogue: z.array(DialogueSchema).default([]),
  documents: z.array(DocumentSchema).default([]),
  quests: z.array(QuestSchema).default([]),
  cutscenes: z.array(CutsceneSchema).default([]),
  switches: z.record(z.string(), z.boolean()).default({}),
  items: z.array(ItemSchema).default([]),
  abilities: z.array(SkillSchema).default([]),
  encounters: z.array(z.any()).default([]),
  shops: z.array(ShopSchema).default([]),
  factions: z.array(z.any()).default([]),
  endings: z.array(z.any()).default([]),
  validators: z.record(z.string(), z.any()).default({}),
});

export type GamePackage = z.infer<typeof GamePackageSchema>;
export type MapData = z.infer<typeof MapDataSchema>;
export type CellData = z.infer<typeof CellSchema>;
export type ObjectData = z.infer<typeof ObjectSchema>;
export type ObjectPart = z.infer<typeof ObjectPartSchema>;
export type ObjectMeshFace = z.infer<typeof ObjectMeshFaceSchema>;
export type ObjectMeshData = z.infer<typeof ObjectMeshSchema>;
export type ObjectMaterialData = z.infer<typeof ObjectMaterialSchema>;
export type ObjectDecalData = z.infer<typeof ObjectDecalSchema>;
export type ObjectReferenceImageData = z.infer<typeof ObjectReferenceImageSchema>;
export type SpriteData = z.infer<typeof SpriteSchema>;
export type DialogueData = z.infer<typeof DialogueSchema>;
export type DialogueNodeData = z.infer<typeof DialogueNodeSchema>;
export type QuestData = z.infer<typeof QuestSchema>;
export type QuestObjectiveData = z.infer<typeof QuestObjectiveSchema>;
export type EntityData = z.infer<typeof EntitySchema>;
export type EntityPlacementData = z.infer<typeof EntityPlacementSchema>;
export type ObjectPlacementData = z.infer<typeof ObjectPlacementSchema>;
export type ItemData = z.infer<typeof ItemSchema>;
export type SkillData = z.infer<typeof SkillSchema>;
export type DocumentData = z.infer<typeof DocumentSchema>;

export type TriggerData = z.infer<typeof TriggerSchema>;
export type EventActionData = z.infer<typeof EventActionSchema>;
export type CutsceneData = z.infer<typeof CutsceneSchema>;
export type ShopData = z.infer<typeof ShopSchema>;

export const createEmptyGamePackage = (): GamePackage => {
  const generatedTown = generateTownCells();
  return {
    schema: "familiar_dark_game_package_v1",
    metadata: {
      title: "The Familiar Dark",
      version: "0.1.0",
      start_map_id: "map_town",
      start_spawn_id: "spawn_intercessor",
    },
    settings: {},
    maps: [
      {
        id: "map_town",
        display_name: "Alderamontico Town",
        width: 40,
        height: 40,
        spawns: [
          {
            id: "spawn_intercessor",
            cell: [0, -10],
            facing: [0, 1],
          },
        ],
        cells: generatedTown.cells,
        props: [],
        custom_object_placements: generatedTown.custom_object_placements,
        entity_placements: [
          { entity_id: "ent_aldric", cell: [-5, -5] },
          { entity_id: "ent_nessa", cell: [6, -6] },
          { entity_id: "ent_merchant", cell: [0, 0] },
          { entity_id: "ent_save", cell: [2, 0] },
        ],
        triggers: [
          {
            id: "trg_intro",
            type: "on_load",
            conditions: [],
            cutscene_id: "cut_intro",
            once: true,
          },
        ],
        exits: [],
      },
    ],
    object_library: objectLibraryPresets as any,
    sprite_library: spriteLibraryPresets as any,
    documents: [
      {
        id: "doc_mercy",
        display_name: "Procedural Mercy Briefing",
        content:
          "The Church has extended procedural mercy to Acolyte Nessa in the form of this inquiry. You are tasked with gathering admissible evidence.",
      },
    ],
    entities: [
      {
        id: "ent_aldric",
        display_name: "Brother Aldric",
        sprite_id: "spr_aldric",
        dialogue_id: "dia_aldric_intro",
        is_npc: true,
        max_hp: 20,
        max_mp: 0,
        attack: 0,
        defense: 0,
        speed: 10,
      },
      {
        id: "ent_nessa",
        display_name: "Acolyte Nessa",
        sprite_id: "spr_nessa",
        dialogue_id: "dia_nessa_1",
        is_npc: true,
        max_hp: 15,
        max_mp: 10,
        attack: 0,
        defense: 0,
        speed: 10,
      },
      {
        id: "ent_mouthstone",
        display_name: "Mouthstone Exile Gate",
        sprite_id: "spr_mouthstone",
        dialogue_id: "dia_mouthstone",
        is_npc: true,
        max_hp: 99,
        max_mp: 0,
        attack: 0,
        defense: 0,
        speed: 0,
      },
      {
        id: "ent_statue",
        display_name: "Bleeding Witness Cordon",
        sprite_id: "spr_witness",
        dialogue_id: "dia_statue",
        is_npc: true,
        max_hp: 99,
        max_mp: 0,
        attack: 0,
        defense: 0,
        speed: 0,
      },
      {
        id: "ent_merchant",
        display_name: "Supply Provisioner",
        sprite_id: "spr_merchant",
        dialogue_id: "dia_merchant",
        is_npc: true,
        max_hp: 10,
        max_mp: 0,
        attack: 0,
        defense: 0,
        speed: 10,
      },
      {
        id: "ent_save",
        display_name: "Flickering Candle",
        sprite_id: "spr_candle",
        dialogue_id: "dia_save",
        is_npc: true,
        max_hp: 99,
        max_mp: 0,
        attack: 0,
        defense: 0,
        speed: 0,
      },
    ],
    dialogue: [
      {
        id: "dia_aldric_intro",
        display_name: "Aldric's Briefing",
        nodes: [
          {
            id: "node_1",
            speaker: "Brother Aldric",
            text: "Welcome, Intercessor. I am Brother Aldric. I wish our meeting was under better circumstances.",
            options: [
              { text: "Tell me about the incident.", next_node_id: "node_2" },
              { text: "What did she do?", next_node_id: "node_2" },
            ],
          },
          {
            id: "node_2",
            speaker: "Brother Aldric",
            text: "Acolyte Nessa... she was my student. She touched the Witness of the Dark Lights. A taboo rite. Her friends were turned to Glass.",
            options: [
              { text: "Is she the witch responsible?", next_node_id: "node_3" },
            ],
          },
          {
            id: "node_3",
            speaker: "Brother Aldric",
            text: "The Church believes so. I only seek the truth, even if it confirms her guilt. Investigate her cell, and the town.",
            options: [{ text: "I will uncover the truth." }],
          },
        ],
      },
      {
        id: "dia_nessa_1",
        display_name: "Nessa's Cell conversation",
        nodes: [
          {
            id: "node_1",
            speaker: "Acolyte Nessa",
            text: "Another Intercessor? Aldric sent you, didn't he? I wanted contact with the Grid, I admit I broke rules... but I'm no witch.",
            options: [
              { text: "Your friends are Glass.", next_node_id: "node_2" },
              { text: "What went wrong?", next_node_id: "node_2" },
            ],
          },
          {
            id: "node_2",
            speaker: "Acolyte Nessa",
            text: "I didn't turn them! The statue began to bleed, it answered someone else's doorway. Mara... it was Mara.",
            options: [{ text: "I will find exactly what happened." }],
          },
        ],
      },
      {
        id: "dia_mouthstone",
        display_name: "Mouthstone",
        nodes: [
          {
            id: "node_1",
            speaker: "System",
            text: "The Mouthstone Exile Gate. A huge black monolith, vertical split, half-sunk in the ground. The boundary to the pagan lands.",
            options: [{ text: "Leave it be." }],
          },
        ],
      },
      {
        id: "dia_statue",
        display_name: "Cordon",
        nodes: [
          {
            id: "node_1",
            speaker: "System",
            text: "The Bleeding Witness. Off-limits beyond the church guard line. It is surrounded by Glass anomalies.",
            options: [{ text: "Step back." }],
          },
        ],
      },
      {
        id: "dia_merchant",
        display_name: "Shopkeeper",
        nodes: [
          {
            id: "node_1",
            speaker: "Provisioner",
            text: "Intercessor. We have supplies if you need to venture out.",
            options: [
              {
                text: "Show me your goods.",
                trigger_cutscene: "cut_open_shop",
              },
              { text: "Not now." },
            ],
          },
        ],
      },
      {
        id: "dia_save",
        display_name: "Save Point",
        nodes: [
          {
            id: "node_1",
            speaker: "System",
            text: "You feel a moment of clarity. (Save point functionality will go here)",
            options: [{ text: "Acknowledge" }],
          },
        ],
      },
    ],
    quests: [
      {
        id: "quest_investigate",
        display_name: "The Witness Investigation",
        description:
          "Investigate Acolyte Nessa's rite and determine if she is a witch.",
        objectives: [
          {
            id: "obj_1",
            description: "Speak with Aldric",
            type: "talk",
            target_id: "ent_aldric",
            count: 1,
          },
          {
            id: "obj_2",
            description: "Visit Nessa in her cell",
            type: "talk",
            target_id: "ent_nessa",
            count: 1,
          },
        ],
      },
    ],
    cutscenes: [
      {
        id: "cut_intro",
        display_name: "Intercessor Ceremony",
        is_blocking: true,
        actions: [{ type: "show_dialogue", dialogue_id: "dia_aldric_intro" }],
      },
      {
        id: "cut_open_shop",
        display_name: "Open Shop",
        is_blocking: true,
        actions: [{ type: "open_shop", shop_id: "shop_town" }],
      },
    ],
    switches: {},
    items: [
      {
        id: "itm_carried_stone",
        display_name: "Nessa's Carried Stone",
        description: "A mundane stone, half devotional token, half wound.",
        icon: "🪨",
        category: "key",
      },
      {
        id: "itm_health_potion",
        display_name: "Health Potion",
        description: "Restores 5 HP.",
        icon: "🧪",
        category: "consumable",
        effects: { heal: 5 },
      },
    ],
    abilities: [
      {
        id: "skl_investigate",
        display_name: "Examine",
        description: "Search for traces of the Grid or pagan work.",
        ap_cost: 100,
        mp_cost: 0,
        element: "none",
        targeting: "single",
        range: 1,
        payloads: [],
      },
    ],
    encounters: [],
    shops: [
      {
        id: "shop_town",
        display_name: "Town Supplies",
        items: [{ item_id: "itm_health_potion", price: 10 }],
      },
    ],
    factions: [],
    endings: [],
    validators: {},
  };
};
