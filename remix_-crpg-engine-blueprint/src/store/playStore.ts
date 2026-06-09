import { create } from "zustand";
import { PlaySave } from "../schema/save";
import { persist } from "zustand/middleware";
import { DialogueData } from "../schema/game";

interface PlayState {
  saveData: PlaySave | null;
  logMessages: string[];
  activeDialogueId: string | null;
  activeDialogueNodeId: string | null;
  activeShopId: string | null;
  initSave: (
    startMapId: string,
    startCell: [number, number],
    startFacing: [number, number],
    version: string,
  ) => void;
  updatePlayer: (cell: [number, number], facing: [number, number]) => void;
  setPlayerSprite: (spriteId?: string) => void;
  addLog: (msg: string) => void;
  updatePlayerHp: (hpChange: number) => void;
  updatePlayerMp: (mpChange: number) => void;
  openShop: (shopId: string) => void;
  closeShop: () => void;
  resetRun: () => void;
  startDialogue: (dialogueId: string, startNodeId: string) => void;
  advanceDialogue: (nextNodeId?: string) => void;
  endDialogue: () => void;
  setQuestState: (questId: string, state: string) => void;
  setFlag: (flagId: string, value: boolean) => void;
  updateEntityState: (entityId: string, updates: any) => void;
  updatePlayerStats: (updates: any) => void;
  loadMap: (
    mapId: string,
    cell: [number, number],
    facing: [number, number],
  ) => void;
  giveItem: (itemId: string, amount: number) => void;
  removeItem: (itemId: string, amount: number) => void;
  updateMoney: (amount: number) => void;
}

export const usePlayStore = create<PlayState>()(
  persist(
    (set) => ({
      saveData: null,
      logMessages: [],
      activeDialogueId: null,
      activeDialogueNodeId: null,
      activeShopId: null,
      initSave: (current_map_id, cell, facing, package_version) =>
        set({
          saveData: {
            schema: "familiar_dark_save_v1",
            package_version,
            current_map_id,
            player: { cell, facing, sprite_id: "spr_hero" },
            playerStats: {
              hp: 20,
              max_hp: 20,
              mp: 10,
              max_mp: 10,
              attack: 5,
              defense: 2,
              speed: 10,
              energy: 1000,
            },
            known_skills: [],
            flags: {},
            quests: {},
            evidence: [],
            inventory: [],
            money: 0,
            entity_states: {},
          },
          logMessages: [`Entered map: ${current_map_id}`],
          activeDialogueId: null,
          activeDialogueNodeId: null,
          activeShopId: null,
        }),
      updatePlayer: (cell, facing) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              player: {
                cell,
                facing,
                sprite_id: state.saveData.player.sprite_id,
              },
            },
          };
        }),
      setPlayerSprite: (spriteId) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              player: { ...state.saveData.player, sprite_id: spriteId },
            },
          };
        }),
      addLog: (msg) =>
        set((state) => ({
          logMessages: [...state.logMessages, msg].slice(-20),
        })),
      updatePlayerHp: (hpChange) =>
        set((state) => {
          if (!state.saveData) return state;
          const newHp = Math.max(
            0,
            Math.min(
              state.saveData.playerStats.max_hp,
              state.saveData.playerStats.hp + hpChange,
            ),
          );
          return {
            saveData: {
              ...state.saveData,
              playerStats: { ...state.saveData.playerStats, hp: newHp },
            },
          };
        }),
      updatePlayerMp: (mpChange) =>
        set((state) => {
          if (!state.saveData) return state;
          const newMp = Math.max(
            0,
            Math.min(
              state.saveData.playerStats.max_mp ?? 10,
              (state.saveData.playerStats.mp ?? 10) + mpChange,
            ),
          );
          return {
            saveData: {
              ...state.saveData,
              playerStats: { ...state.saveData.playerStats, mp: newMp },
            },
          };
        }),
      resetRun: () =>
        set({
          saveData: null,
          logMessages: [],
          activeDialogueId: null,
          activeDialogueNodeId: null,
        }),
      startDialogue: (dialogueId, startNodeId) =>
        set({
          activeDialogueId: dialogueId,
          activeDialogueNodeId: startNodeId,
        }),
      advanceDialogue: (nextNodeId) =>
        set((state) => {
          if (!nextNodeId) {
            return { activeDialogueId: null, activeDialogueNodeId: null };
          }
          return { activeDialogueNodeId: nextNodeId };
        }),
      endDialogue: () =>
        set({ activeDialogueId: null, activeDialogueNodeId: null }),
      setQuestState: (questId, questState) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              quests: {
                ...state.saveData.quests,
                [questId]: questState,
              },
            },
          };
        }),
      setFlag: (flagId, value) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              flags: { ...state.saveData.flags, [flagId]: value },
            },
          };
        }),
      updateEntityState: (entityId, updates) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              entity_states: {
                ...state.saveData.entity_states,
                [entityId]: {
                  ...(state.saveData.entity_states?.[entityId] || {}),
                  ...updates,
                },
              },
            },
          };
        }),
      updatePlayerStats: (updates) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              playerStats: { ...state.saveData.playerStats, ...updates },
            },
          };
        }),
      loadMap: (mapId, cell, facing) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              current_map_id: mapId,
              player: { cell, facing },
            },
            logMessages: [...state.logMessages, `Entered map: ${mapId}`],
          };
        }),
      giveItem: (itemId, amount) =>
        set((state) => {
          if (!state.saveData) return state;
          const inventory = [...(state.saveData.inventory || [])];
          const existing = inventory.find((i) => i.id === itemId);
          if (existing) {
            existing.count += amount;
          } else {
            inventory.push({ id: itemId, count: amount });
          }
          return { saveData: { ...state.saveData, inventory } };
        }),
      removeItem: (itemId, amount) =>
        set((state) => {
          if (!state.saveData) return state;
          const inventory = (state.saveData.inventory || [])
            .map((i) => {
              if (i.id === itemId) {
                return { ...i, count: Math.max(0, i.count - amount) };
              }
              return i;
            })
            .filter((i) => i.count > 0);
          return { saveData: { ...state.saveData, inventory } };
        }),
      updateMoney: (amount) =>
        set((state) => {
          if (!state.saveData) return state;
          return {
            saveData: {
              ...state.saveData,
              money: Math.max(0, (state.saveData.money || 0) + amount),
            },
          };
        }),
      openShop: (shopId) => set({ activeShopId: shopId }),
      closeShop: () => set({ activeShopId: null }),
    }),
    {
      name: "crpg-run-save",
    },
  ),
);
