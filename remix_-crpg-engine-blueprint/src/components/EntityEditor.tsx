import React, { useState } from "react";
import { useEngineStore } from "../store/engineStore";
import { EntityData } from "../schema/game";
import { Plus, Skull, Trash2, ChevronLeft, Sparkles } from "lucide-react";
import { AIGenerationModal } from "./AIGenerationModal";

export function EntityEditor() {
  const { gamePackage, selectedEntityId, setSelectedEntityId, addEntity, updateEntity } = useEngineStore();
  const [showAIModal, setShowAIModal] = useState(false);

  const activeEntity = gamePackage.entities.find(e => e.id === selectedEntityId) || null;

  const handleCreateEntity = () => {
    const id = `entity_${Date.now()}`;
    const newEntity: EntityData = {
      id,
      display_name: "New Enemy",
      is_npc: false,
      max_hp: 10,
      max_mp: 0,
      attack: 2,
      defense: 1,
      speed: 10,
    };
    addEntity(newEntity);
    setSelectedEntityId(id);
  };

  return (
    <div className="flex h-full w-full relative">
      {/* Entity List */}
      <div className={`${activeEntity ? "hidden lg:flex" : "flex"} w-full lg:w-64 bg-neutral-900 border-r border-neutral-800 flex-col h-full z-10 shrink-0`}>
        <div className="p-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-950">
          <h2 className="text-sm font-semibold text-neutral-300 uppercase tracking-wider">Entities</h2>
          <div className="flex gap-2">
            <button 
              onClick={() => setShowAIModal(true)}
              title="Generate Entity"
              className="p-1.5 text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-md transition-colors"
            >
              <Sparkles className="w-4 h-4" />
            </button>
            <button 
              onClick={handleCreateEntity}
              className="p-1 px-2 border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded text-xs transition-colors flex items-center justify-center"
            >
              New
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {gamePackage.entities.map(entity => (
            <button
              key={entity.id}
              onClick={() => setSelectedEntityId(entity.id)}
              className={`w-full text-left px-3 py-2 rounded text-sm transition-colors flex items-center justify-between group ${
                selectedEntityId === entity.id 
                  ? "bg-emerald-500/10 text-emerald-400" 
                  : "text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-200"
              }`}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <Skull className={`w-4 h-4 shrink-0 ${selectedEntityId === entity.id ? "text-emerald-500" : "text-neutral-600"}`} />
                <span className="truncate">{entity.display_name || "Unnamed Entity"}</span>
              </div>
            </button>
          ))}
          {gamePackage.entities.length === 0 && (
            <div className="text-center text-xs text-neutral-600 mt-8">
              No entities created yet.
            </div>
          )}
        </div>
      </div>

      {/* Editor Panel */}
      {activeEntity ? (
        <div className="flex-1 overflow-y-auto p-4 lg:p-8 bg-neutral-950 w-full block">
          {activeEntity && (
             <div className="lg:hidden mb-4 flex items-center gap-2">
               <button 
                 onClick={() => setSelectedEntityId(null)}
                 className="p-1.5 -ml-1.5 text-neutral-400 hover:text-white bg-neutral-900 rounded-md"
               >
                 <ChevronLeft className="w-5 h-5" />
               </button>
               <span className="text-sm font-medium text-neutral-300">Back to Entities</span>
             </div>
          )}
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-neutral-500 font-medium tracking-wide">ID (Internal)</label>
                <input 
                  type="text" 
                  value={activeEntity.id}
                  disabled
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-500 cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-500 font-medium tracking-wide">Display Name</label>
                <input 
                  type="text" 
                  value={activeEntity.display_name || ""}
                  onChange={(e) => updateEntity(activeEntity.id, { display_name: e.target.value })}
                  placeholder="e.g. Goblin Slime"
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div className="space-y-1.5 mt-4">
                <label className="flex items-center gap-2 text-sm text-neutral-300">
                  <input 
                    type="checkbox"
                    checked={activeEntity.is_npc || false}
                    onChange={(e) => updateEntity(activeEntity.id, { is_npc: e.target.checked })}
                    className="rounded bg-neutral-900 border-neutral-700"
                  />
                  Is friendly NPC (has dialogue)
                </label>
              </div>

              {activeEntity.is_npc ? (
                <div className="space-y-1.5">
                  <label className="text-xs text-neutral-500 font-medium tracking-wide">Linked Dialogue</label>
                  <select
                    className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    value={activeEntity.dialogue_id || ""}
                    onChange={(e) => updateEntity(activeEntity.id, { dialogue_id: e.target.value })}
                  >
                    <option value="">-- None --</option>
                    {gamePackage.dialogue.map((d) => (
                      <option key={d.id} value={d.id}>{d.display_name || d.id}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-neutral-500 font-medium tracking-wide">Max HP</label>
                    <input 
                      type="number" 
                      value={activeEntity.max_hp || 10}
                      onChange={(e) => updateEntity(activeEntity.id, { max_hp: parseInt(e.target.value) || 0 })}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-neutral-500 font-medium tracking-wide">Attack</label>
                    <input 
                      type="number" 
                      value={activeEntity.attack || 2}
                      onChange={(e) => updateEntity(activeEntity.id, { attack: parseInt(e.target.value) || 0 })}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-neutral-500 font-medium tracking-wide">Defense</label>
                    <input 
                      type="number" 
                      value={activeEntity.defense || 1}
                      onChange={(e) => updateEntity(activeEntity.id, { defense: parseInt(e.target.value) || 0 })}
                      className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs text-neutral-500 font-medium tracking-wide">Entity Sprite</label>
                <select
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  value={activeEntity.sprite_id || ""}
                  onChange={(e) => updateEntity(activeEntity.id, { sprite_id: e.target.value })}
                >
                  <option value="">-- None (Simple Box) --</option>
                  {gamePackage.sprite_library.map((s) => (
                    <option key={s.id} value={s.id}>{s.display_name || s.id}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="hidden lg:flex flex-1 flex-col items-center justify-center text-neutral-400 bg-neutral-950">
          <Skull className="w-12 h-12 mb-4 opacity-20" />
          <h2 className="text-xl font-medium">No Entity Selected</h2>
          <p className="text-sm mt-1 opacity-70">Create or select an enemy to define its stats.</p>
        </div>
      )}
      {showAIModal && (
        <AIGenerationModal
          title="Generate Entities"
          placeholder="e.g. Generate a green slime monster with low HP and high defense..."
          schema={{
            type: "ARRAY",
            items: {
               type: "OBJECT",
               properties: {
                  id: { type: "STRING" },
                  display_name: { type: "STRING" },
                  type: { type: "STRING", description: "Must be one of: 'npc', 'enemy'." },
                  model_id: { type: "STRING", description: "Use common generic IDs like 'obj_npc' or 'obj_enemy' or leave blank." },
                  stats: {
                     type: "OBJECT",
                     properties: {
                        hp: { type: "NUMBER" },
                        max_hp: { type: "NUMBER" },
                        level: { type: "NUMBER" },
                        attack: { type: "NUMBER" },
                        defense: { type: "NUMBER" },
                        speed: { type: "NUMBER" }
                     }
                  },
                  behavior: { type: "STRING", description: "E.g. idle, random_wander, aggressive, patrol" }
               },
               required: ["id", "display_name", "type", "stats"]
            }
          }}
          onGenerate={(data) => {
             const newEntities = Array.isArray(data) ? data : [data];
             newEntities.forEach(e => addEntity(e));
             if (newEntities.length > 0) setSelectedEntityId(newEntities[0].id);
          }}
          onClose={() => setShowAIModal(false)}
        />
      )}
    </div>
  );
}
