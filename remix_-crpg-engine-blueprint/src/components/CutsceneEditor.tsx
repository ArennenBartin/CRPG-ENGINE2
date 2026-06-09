import React, { useState } from "react";
import { useEngineStore } from "../store/engineStore";
import { CutsceneData, EventActionData } from "../schema/game";
import { Plus, Trash2, Film, Sparkles } from "lucide-react";
import { AIGenerationModal } from "./AIGenerationModal";

export function CutsceneEditor() {
  const { gamePackage, setGamePackage } = useEngineStore();
  const [selectedId, setSelectedId] = useState<string | null>(gamePackage.cutscenes[0]?.id || null);
  const [showAIModal, setShowAIModal] = useState(false);

  const activeCutscene = gamePackage.cutscenes.find(c => c.id === selectedId) || null;

  const updateGamePackage = (updates: any) => setGamePackage({ ...gamePackage, ...updates });

  const handleCreate = () => {
    const id = `cutscene_${Date.now()}`;
    const newCutscene: CutsceneData = {
      id,
      display_name: "New Cutscene",
      is_blocking: true,
      actions: []
    };
    updateGamePackage({ cutscenes: [...gamePackage.cutscenes, newCutscene] });
    setSelectedId(id);
  };

  const updateActive = (updates: Partial<CutsceneData>) => {
    if (!activeCutscene) return;
    const newCutscenes = gamePackage.cutscenes.map(c => c.id === activeCutscene.id ? { ...c, ...updates } : c);
    updateGamePackage({ cutscenes: newCutscenes });
  };

  const addAction = () => {
    if (!activeCutscene) return;
    updateActive({
      actions: [...activeCutscene.actions, { type: "wait", duration: 1000 }]
    });
  };

  const updateAction = (index: number, updates: Partial<EventActionData>) => {
    if (!activeCutscene) return;
    const newActions = [...activeCutscene.actions];
    newActions[index] = { ...newActions[index], ...updates };
    updateActive({ actions: newActions });
  };

  const removeAction = (index: number) => {
    if (!activeCutscene) return;
    const newActions = activeCutscene.actions.filter((_, i) => i !== index);
    updateActive({ actions: newActions });
  };

  return (
    <div className="flex flex-col md:flex-row h-full w-full relative">
      <div className={`${activeCutscene ? "hidden md:flex" : "flex"} w-full md:w-64 bg-neutral-900 border-r border-neutral-800 flex-col h-full shrink-0`}>
        <div className="p-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-950">
          <h2 className="text-sm font-semibold text-neutral-300 uppercase tracking-wider">Cutscenes</h2>
          <div className="flex gap-2">
            <button onClick={() => setShowAIModal(true)} title="Generate Cutscene" className="p-1.5 text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-md transition-colors">
              <Sparkles className="w-4 h-4" />
            </button>
            <button onClick={handleCreate} className="p-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-md transition-colors">
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {gamePackage.cutscenes.map(c => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors flex items-center gap-2 ${selectedId === c.id ? "bg-neutral-800 text-white font-medium" : "text-neutral-400 hover:bg-neutral-800/50"}`}
            >
              <Film className="w-4 h-4 shrink-0" />
              <span className="truncate">{c.display_name || c.id}</span>
            </button>
          ))}
          {gamePackage.cutscenes.length === 0 && <p className="text-xs text-neutral-500 p-4 text-center">No cutscenes created yet.</p>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-neutral-950">
        {activeCutscene ? (
          <div className="max-w-2xl space-y-6">
            <div className="flex items-center justify-between">
               <button onClick={() => setSelectedId(null)} className="md:hidden text-sm text-neutral-400 hover:text-white mb-2">Back to List</button>
            </div>
            <div className="space-y-4 bg-neutral-900 p-4 rounded-xl border border-neutral-800">
              <div className="space-y-1.5">
                <label className="text-xs text-neutral-500 font-medium">Name</label>
                <input 
                  type="text" 
                  value={activeCutscene.display_name || activeCutscene.id}
                  onChange={(e) => updateActive({ display_name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-lg py-2 px-3 text-sm text-neutral-200 outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={activeCutscene.is_blocking}
                  onChange={e => updateActive({ is_blocking: e.target.checked })}
                  className="w-4 h-4 bg-neutral-950 border border-neutral-800 rounded"
                />
                <span className="text-sm text-neutral-300">Blocking (Pauses player input)</span>
              </div>
            </div>

            <div className="space-y-4 border-t border-neutral-800 pt-4">
              <div className="flex justify-between items-center bg-neutral-900 px-4 py-2 rounded-lg border border-neutral-800">
                <h3 className="font-medium text-neutral-200">Event Actions</h3>
                <button onClick={addAction} className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-3 py-1.5 rounded flex items-center gap-1.5">
                  <Plus className="w-3 h-3" /> Add Action
                </button>
              </div>

              {activeCutscene.actions.map((action, i) => (
                <div key={i} className="flex gap-4 items-start bg-neutral-900/50 p-4 rounded-xl border border-neutral-800 relative group">
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-neutral-500 w-8">{i + 1}.</span>
                      <select
                        value={action.type}
                        onChange={e => updateAction(i, { type: e.target.value as any })}
                        className="bg-neutral-950 border border-neutral-800 rounded py-1.5 px-2 text-sm text-neutral-300 outline-none w-40"
                      >
                        <option value="wait">Wait</option>
                        <option value="show_dialogue">Dialogue</option>
                        <option value="move_player">Move Player</option>
                        <option value="move_entity">Move Entity</option>
                        <option value="set_switch">Set Switch</option>
                        <option value="play_sound">Play Sound</option>
                        <option value="teleport_player">Teleport Player</option>
                        <option value="give_item">Give Item</option>
                        <option value="remove_item">Remove Item</option>
                        <option value="read_document">Read Document</option>
                        <option value="set_player_sprite">Set Player Sprite</option>
                        <option value="heal_player">Heal Player</option>
                        <option value="give_currency">Give Currency</option>
                        <option value="remove_currency">Remove Currency</option>
                        <option value="open_shop">Open Shop</option>
                      </select>
                    </div>

                    <div className="pl-10 flex flex-wrap gap-2">
                      {action.type === "wait" && (
                        <input
                          type="number"
                          placeholder="Duration (ms)"
                          value={action.duration || 1000}
                          onChange={e => updateAction(i, { duration: parseInt(e.target.value) })}
                          className="w-32 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300"
                        />
                      )}
                      {(action.type === "show_dialogue") && (
                        <>
                          <select value={action.dialogue_id || ""} onChange={e => updateAction(i, { dialogue_id: e.target.value })} className="bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300">
                            <option value="">Select Dialogue...</option>
                            {gamePackage.dialogue.map(d => <option key={d.id} value={d.id}>{d.display_name}</option>)}
                          </select>
                        </>
                      )}
                      {(action.type === "give_item" || action.type === "remove_item") && (
                        <>
                          <select value={action.item_id || ""} onChange={e => updateAction(i, { item_id: e.target.value })} className="bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300 max-w-[150px]">
                            <option value="">Select Item...</option>
                            {gamePackage.items?.map(it => <option key={it.id} value={it.id}>{it.display_name}</option>)}
                          </select>
                          <input type="number" placeholder="x Amount" value={action.amount || 1} onChange={e => updateAction(i, { amount: parseInt(e.target.value) })} className="w-20 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                        </>
                      )}
                      {(action.type === "move_player" || action.type === "move_entity" || action.type === "teleport_player") && (
                        <>
                          {action.type === "move_entity" && (
                            <input type="text" placeholder="Entity ID" value={action.entity_id || ""} onChange={e => updateAction(i, { entity_id: e.target.value })} className="w-32 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                          )}
                          <input type="number" placeholder="X" value={action.cell?.[0] ?? 0} onChange={e => updateAction(i, { cell: [parseInt(e.target.value), action.cell?.[1] || 0] })} className="w-16 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                          <input type="number" placeholder="Z" value={action.cell?.[1] ?? 0} onChange={e => updateAction(i, { cell: [action.cell?.[0] || 0, parseInt(e.target.value)] })} className="w-16 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                        </>
                      )}
                      {action.type === "teleport_player" && (
                        <input type="text" placeholder="Map ID (optional)" value={action.map_id || ""} onChange={e => updateAction(i, { map_id: e.target.value })} className="w-32 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                      )}
                      {action.type === "set_switch" && (
                        <>
                          <input type="text" placeholder="Switch ID" value={action.switch_id || "my_switch"} onChange={e => updateAction(i, { switch_id: e.target.value })} className="w-32 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                          <select value={action.switch_value ? "true" : "false"} onChange={e => updateAction(i, { switch_value: e.target.value === "true" })} className="bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300">
                            <option value="true">True</option>
                            <option value="false">False</option>
                          </select>
                        </>
                      )}
                      {action.type === "set_player_sprite" && (
                        <>
                          <select value={action.sprite_id || ""} onChange={e => updateAction(i, { sprite_id: e.target.value || undefined })} className="bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300">
                            <option value="">Default Player Sprite</option>
                            {gamePackage.sprite_library?.map(s => <option key={s.id} value={s.id}>{s.id}</option>)}
                          </select>
                        </>
                      )}
                      {action.type === "read_document" && (
                        <>
                          <select value={action.document_id || ""} onChange={e => updateAction(i, { document_id: e.target.value })} className="bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300 max-w-[200px]">
                            <option value="">Select Document...</option>
                            {gamePackage.documents?.map(d => <option key={d.id} value={d.id}>{d.display_name}</option>)}
                          </select>
                        </>
                      )}
                      {action.type === "open_shop" && (
                        <>
                          <select value={action.shop_id || ""} onChange={e => updateAction(i, { shop_id: e.target.value })} className="bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300 max-w-[200px]">
                            <option value="">Select Shop...</option>
                            {gamePackage.shops?.map(s => <option key={s.id} value={s.id}>{s.display_name}</option>)}
                          </select>
                        </>
                      )}
                      {(action.type === "heal_player" || action.type === "give_currency" || action.type === "remove_currency") && (
                        <>
                          <input type="number" placeholder="Amount" value={action.amount || 0} onChange={e => updateAction(i, { amount: parseInt(e.target.value) })} className="w-20 bg-neutral-950 border border-neutral-800 rounded py-1 px-2 text-sm text-neutral-300" />
                        </>
                      )}
                    </div>
                  </div>
                  <button onClick={() => removeAction(i)} className="text-neutral-500 hover:text-red-400 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {activeCutscene.actions.length === 0 && <p className="text-sm text-neutral-500 text-center py-4">No actions.</p>}
            </div>
          </div>
        ) : (
          <div className="hidden md:flex h-full w-full items-center justify-center text-neutral-500">
            Select or create a cutscene
          </div>
        )}
      </div>
      {showAIModal && (
        <AIGenerationModal
          title="Generate Cutscene"
          placeholder="e.g. A guard spots you, walks over, talks to you, then sets a flag..."
          schema={{
            type: "ARRAY",
            items: {
               type: "OBJECT",
               properties: {
                  id: { type: "STRING" },
                  display_name: { type: "STRING" },
                  is_blocking: { type: "BOOLEAN" },
                  actions: {
                     type: "ARRAY",
                     items: {
                        type: "OBJECT",
                        properties: {
                           type: { type: "STRING", description: "Must be: wait, show_dialogue, set_switch, move_player, move_entity, teleport_player" },
                           duration: { type: "NUMBER" },
                           dialogue_id: { type: "STRING" },
                           node_id: { type: "STRING" },
                           switch_id: { type: "STRING" },
                           switch_value: { type: "BOOLEAN" },
                           entity_id: { type: "STRING" },
                           cell: { type: "ARRAY", items: { type: "NUMBER" } },
                           facing: { type: "ARRAY", items: { type: "NUMBER" } },
                           map_id: { type: "STRING" }
                        },
                        required: ["type"]
                     }
                  }
               },
               required: ["id", "display_name", "actions"]
            }
          }}
          onGenerate={(data) => {
             const newCuts = Array.isArray(data) ? data : [data];
             updateGamePackage({ cutscenes: [...gamePackage.cutscenes, ...newCuts] });
             if (newCuts.length > 0) setSelectedId(newCuts[0].id);
          }}
          onClose={() => setShowAIModal(false)}
        />
      )}
    </div>
  );
}
