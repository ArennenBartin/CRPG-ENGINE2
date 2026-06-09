import React from "react";
import { useEngineStore } from "../store/engineStore";
import { Plus, Trash2, Store } from "lucide-react";
import { ShopData } from "../schema/game";

export function ShopEditor() {
  const { gamePackage, addShop, updateShop, selectedShopId, setSelectedShopId } = useEngineStore();

  const activeShop = gamePackage.shops?.find((s) => s.id === selectedShopId) || null;

  const handleCreate = () => {
    const id = `shop_${Date.now()}`;
    const newShop: ShopData = {
      id,
      display_name: "New Shop",
      items: [],
    };
    addShop(newShop);
    setSelectedShopId(id);
  };

  const handleUpdate = (updates: Partial<ShopData>) => {
    if (!activeShop) return;
    updateShop(activeShop.id, updates);
  };

  const addItemToShop = () => {
    if (!activeShop) return;
    const items = [...activeShop.items, { item_id: "", price: 10 }];
    updateShop(activeShop.id, { items });
  };

  const updateShopItem = (idx: number, updates: any) => {
    if (!activeShop) return;
    const items = [...activeShop.items];
    items[idx] = { ...items[idx], ...updates };
    updateShop(activeShop.id, { items });
  };

  const removeShopItem = (idx: number) => {
    if (!activeShop) return;
    const items = activeShop.items.filter((_, i) => i !== idx);
    updateShop(activeShop.id, { items });
  };

  return (
    <div className="flex h-full bg-neutral-900 border border-neutral-800 rounded-lg overflow-hidden m-4">
      <div className="w-64 bg-neutral-950 border-r border-neutral-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-neutral-800 flex justify-between items-center bg-neutral-900/50">
          <h2 className="text-sm font-semibold text-neutral-200">Shops</h2>
          <button onClick={handleCreate} className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 rounded-md transition-colors">
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto w-full">
          {gamePackage.shops?.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedShopId(s.id)}
              className={`w-full text-left px-4 py-3 border-b flex items-center justify-between transition-colors ${selectedShopId === s.id ? "bg-neutral-800 border-neutral-700 border-l-2 border-l-amber-500" : "border-neutral-800/50 hover:bg-neutral-800/50 border-l-2 border-l-transparent"}`}
            >
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-neutral-200 truncate">{s.display_name}</span>
                <span className="text-xs text-neutral-500 truncate">{s.id}</span>
              </div>
            </button>
          ))}
          {(!gamePackage.shops || gamePackage.shops.length === 0) && (
            <div className="p-4 text-center text-neutral-500 text-sm">No shops yet.</div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-neutral-900 overflow-y-auto">
        {activeShop ? (
          <div className="max-w-3xl w-full p-6 space-y-6 mx-auto">
            <div className="flex justify-between items-start">
               <div>
                  <h2 className="text-lg font-bold text-white mb-1">Edit Shop</h2>
                  <p className="text-xs text-neutral-500 font-mono">{activeShop.id}</p>
               </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">Display Name</label>
                <input
                  type="text"
                  value={activeShop.display_name}
                  onChange={(e) => handleUpdate({ display_name: e.target.value })}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-medium text-neutral-400">Shop Items</label>
                  <button onClick={addItemToShop} className="text-xs bg-neutral-800 hover:bg-neutral-700 text-white px-2 py-1 rounded">Add Item</button>
                </div>
                <div className="space-y-2">
                  {activeShop.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2 items-center bg-neutral-950 p-2 rounded border border-neutral-800">
                      <select 
                        value={item.item_id} 
                        onChange={e => updateShopItem(idx, { item_id: e.target.value })}
                        className="flex-1 bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-sm text-white"
                      >
                        <option value="">Select Item...</option>
                        {gamePackage.items?.map(i => <option key={i.id} value={i.id}>{i.display_name}</option>)}
                      </select>
                      <input 
                        type="number" 
                        value={item.price} 
                        onChange={e => updateShopItem(idx, { price: parseInt(e.target.value) || 0 })}
                        className="w-24 bg-neutral-900 border border-neutral-700 rounded px-2 py-1 text-sm text-white"
                        placeholder="Price"
                      />
                      <button onClick={() => removeShopItem(idx)} className="p-1 text-red-400 hover:bg-red-500/20 rounded"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}
                  {activeShop.items.length === 0 && (
                     <div className="text-center text-sm text-neutral-500 py-4 border border-dashed border-neutral-800 rounded">No items in this shop.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-neutral-500">
            <Store className="w-12 h-12 mb-4 opacity-20" />
            <p>Select a shop or create a new one to start editing.</p>
          </div>
        )}
      </div>
    </div>
  );
}
