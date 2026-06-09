export interface PlaySave {
  schema: "familiar_dark_save_v1";
  package_version: string;
  current_map_id: string;
  player: {
    cell: [number, number];
    facing: [number, number];
    sprite_id?: string;
  };
  playerStats: {
    hp: number;
    max_hp: number;
    mp: number;
    max_mp: number;
    attack: number;
    defense: number;
    speed: number;
    energy: number;
  };
  known_skills: string[];
  flags: Record<string, any>;
  quests: Record<string, any>;
  evidence: string[];
  inventory: { id: string; count: number }[];
  money: number;
  entity_states: Record<string, any>;
}
