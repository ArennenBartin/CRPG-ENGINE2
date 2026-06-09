import React, { useState } from "react";
import { useEngineStore, EditorMode } from "../store/engineStore";
import { Home, Play, Map, Box, MessageSquare, BookOpen, Swords, FileJson, Upload, Menu, X, Image as ImageIcon, Undo2, Redo2, Sparkles, Briefcase, FileText, Eye } from "lucide-react";
import { PlayMode } from "./PlayMode";
import { MapEditor } from "./MapEditor";
import { ModelMaker } from "./ModelMaker";
import { ModelGallery } from "./ModelGallery";
import { SpriteCreator } from "./SpriteCreator";
import { DialogueEditor } from "./DialogueEditor";
import { QuestEditor } from "./QuestEditor";
import { EntityEditor } from "./EntityEditor";
import { CutsceneEditor } from "./CutsceneEditor";
import { ItemEditor } from "./ItemEditor";
import { DocumentEditor } from "./DocumentEditor";
import { ShopEditor } from "./ShopEditor";
import { SkillEditor } from "./SkillEditor";
import { Store } from "lucide-react";

export function AppShell() {
  const { mode, setMode, undo, redo, undoStack, redoStack } = useEngineStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Group nav items by primary and secondary for mobile
  const mainNavItems: { id: EditorMode; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="w-6 h-6 sm:w-5 sm:h-5" /> },
    { id: "map_editor", label: "Map", icon: <Map className="w-6 h-6 sm:w-5 sm:h-5" /> },
    { id: "play", label: "Play", icon: <Play className="w-6 h-6 sm:w-5 sm:h-5" /> },
  ];

  const secondaryNavItems: { id: EditorMode; label: string; icon: React.ReactNode }[] = [
    { id: "model_maker", label: "Models", icon: <Box className="w-5 h-5" /> },
    { id: "model_gallery", label: "Model QA", icon: <Eye className="w-5 h-5" /> },
    { id: "sprite_creator", label: "Sprites", icon: <ImageIcon className="w-5 h-5" /> },
    { id: "dialogue_editor", label: "Dialogue", icon: <MessageSquare className="w-5 h-5" /> },
    { id: "quest_editor", label: "Quests", icon: <BookOpen className="w-5 h-5" /> },
    { id: "entity_editor", label: "Entities", icon: <Swords className="w-5 h-5" /> },
    { id: "cutscene_editor", label: "Events", icon: <FileJson className="w-5 h-5" /> },
    { id: "item_editor", label: "Items", icon: <Briefcase className="w-5 h-5" /> },
    { id: "document_editor", label: "Documents", icon: <FileText className="w-5 h-5" /> },
    { id: "shop_editor", label: "Shops", icon: <Store className="w-5 h-5" /> },
    { id: "skill_editor", label: "Skills", icon: <Sparkles className="w-5 h-5" /> },
  ];

  const allNavItems = [...mainNavItems, ...secondaryNavItems];

  return (
    <div className="flex flex-col sm:flex-row h-screen bg-neutral-900 text-neutral-100 font-sans overflow-hidden overscroll-none">
      {/* Desktop Sidebar Navigation */}
      <nav className="hidden sm:flex w-64 bg-neutral-950 border-r border-neutral-800 flex-col z-20">
        <div className="p-4 border-b border-neutral-800">
          <h1 className="text-xl font-bold tracking-tight">CRPG Engine</h1>
          <p className="text-xs text-neutral-500 mt-1">AI Studio Jam</p>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {allNavItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => setMode(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    mode === item.id
                      ? "bg-neutral-800 text-white font-medium"
                      : "text-neutral-400 hover:bg-neutral-800/50 hover:text-white"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Mobile Header */}
      <header className="sm:hidden h-14 shrink-0 border-b border-neutral-800 flex items-center px-4 justify-between bg-neutral-950 z-20">
        <div className="flex items-center gap-3 z-30">
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="text-neutral-400 hover:text-white p-1">
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <h1 className="text-lg font-bold tracking-tight">CRPG Engine</h1>
        </div>
        <div className="flex items-center gap-2 z-30">
          <button
            onClick={undo}
            disabled={undoStack.length === 0}
            className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Undo2 className="w-5 h-5" />
          </button>
          <button
            onClick={redo}
            disabled={redoStack.length === 0}
            className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Redo2 className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="sm:hidden absolute inset-0 top-14 bg-neutral-900/95 backdrop-blur-sm z-30 overflow-y-auto">
          <ul className="p-4 space-y-2">
            {allNavItems.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => {
                    setMode(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl text-base transition-colors ${
                    mode === item.id
                      ? "bg-neutral-800 text-white font-medium"
                      : "text-neutral-400 hover:bg-neutral-800/50 hover:text-white"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-0 relative z-10 w-full mb-16 sm:mb-0 bg-neutral-900">
        <header className="hidden sm:flex h-14 shrink-0 border-b border-neutral-800 items-center px-6 justify-between bg-neutral-900/80 backdrop-blur-sm sticky top-0 z-10">
          <h2 className="text-sm font-medium text-neutral-400 capitalize">
            {allNavItems.find((n) => n.id === mode)?.label}
          </h2>
          <div className="flex items-center gap-2">
            <button
              onClick={undo}
              disabled={undoStack.length === 0}
              className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Undo (Global)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Redo (Global)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </header>
        
        <div className="flex-1 overflow-auto h-full w-full">
          {mode === "home" && <HomePanel />}
          {mode === "play" && <PlayMode />}
          {mode === "map_editor" && <MapEditor />}
          {mode === "model_maker" && <ModelMaker />}
          {mode === "model_gallery" && <ModelGallery />}
          {mode === "sprite_creator" && <SpriteCreator />}
          {mode === "dialogue_editor" && <DialogueEditor />}
          {mode === "quest_editor" && <QuestEditor />}
          {mode === "entity_editor" && <EntityEditor />}
          {mode === "cutscene_editor" && <CutsceneEditor />}
          {mode === "item_editor" && <ItemEditor />}
          {mode === "document_editor" && <DocumentEditor />}
          {mode === "shop_editor" && <ShopEditor />}
          {mode === "skill_editor" && <SkillEditor />}
          {mode === "encounter_editor" && <div className="p-6">Encounter Editor - Coming Soon</div>}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 h-16 bg-neutral-950 border-t border-neutral-800 flex justify-around items-center px-2 z-20 pb-[env(safe-area-inset-bottom)]">
        {mainNavItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setMode(item.id);
              setMobileMenuOpen(false);
            }}
            className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-colors ${
              mode === item.id ? "text-white" : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            {item.icon}
            <span className="text-[10px] font-medium">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

function HomePanel() {
  const { gamePackage, exportPackage, importPackage } = useEngineStore();

  const handleImport = () => {
    const json = prompt("Paste your game_package.json content here:");
    if (json) {
      importPackage(json);
    }
  };

  const handleExport = () => {
    const json = exportPackage();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "game_package.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <div>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">Project Dashboard</h2>
        <p className="text-sm sm:text-base text-neutral-400 mt-2">Manage your game package and editor settings.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-neutral-800/50 rounded-xl border border-neutral-700/50 p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-medium">Current Game</h3>
          <div className="space-y-2 text-sm text-neutral-300">
            <div className="flex justify-between border-b border-neutral-700 pb-2">
              <span className="text-neutral-500">Title</span>
              <span className="font-medium text-white">{gamePackage.metadata.title}</span>
            </div>
            <div className="flex justify-between border-b border-neutral-700 pb-2">
              <span className="text-neutral-500">Version</span>
              <span className="font-medium text-white">{gamePackage.metadata.version}</span>
            </div>
            <div className="flex justify-between border-b border-neutral-700 pb-2">
              <span className="text-neutral-500">Total Maps</span>
              <span className="font-medium text-white">{gamePackage.maps.length}</span>
            </div>
          </div>
        </div>

        <div className="bg-neutral-800/50 rounded-xl border border-neutral-700/50 p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-medium">Data Management</h3>
          <p className="text-sm text-neutral-400 mb-4">Import or export your game package as JSON.</p>
          
          <div className="flex flex-col gap-3">
            <button
              onClick={handleExport}
              className="flex items-center justify-center gap-2 bg-neutral-700 hover:bg-neutral-600 text-white font-medium py-3 sm:py-2 px-4 rounded-lg transition-colors active:scale-[0.98]"
            >
              <FileJson className="w-5 h-5 sm:w-4 sm:h-4" />
              Export Package
            </button>
            <button
              onClick={handleImport}
              className="flex items-center justify-center gap-2 bg-neutral-900 border border-neutral-700 hover:bg-neutral-800 text-neutral-300 font-medium py-3 sm:py-2 px-4 rounded-lg transition-colors active:scale-[0.98]"
            >
              <Upload className="w-5 h-5 sm:w-4 sm:h-4" />
              Import Package
            </button>
          </div>
        </div>
        <div className="bg-neutral-800/50 rounded-xl border border-neutral-700/50 p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-medium">Global Settings</h3>
          <p className="text-sm text-neutral-400 mb-4">Configure player appearance and general settings.</p>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-sm text-neutral-500 font-medium">Player Sprite</label>
              <select
                className="w-full bg-neutral-900 border border-neutral-700 rounded-md py-2 px-3 text-sm text-neutral-200 outline-none focus:border-neutral-500 transition-colors"
                value={gamePackage.settings?.player_sprite_id || ""}
                onChange={(e) => useEngineStore.getState().updateSettings({ player_sprite_id: e.target.value })}
              >
                <option value="">Default Indicator</option>
                {gamePackage.sprite_library.map(s => (
                  <option key={s.id} value={s.id}>{s.display_name || s.id}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
