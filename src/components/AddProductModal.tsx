import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldPlus, Loader2 } from 'lucide-react';
import { productService } from '../services/storeService';
import { Product, ProductType } from '../types';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProductAdded: () => void;
}

export function AddProductModal({ isOpen, onClose, onProductAdded }: AddProductModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<ProductType>('single');
  const [set, setSet] = useState('');
  const [rarity, setRarity] = useState('');
  const [price, setPrice] = useState<number | ''>('');
  const [stock, setStock] = useState<number | ''>('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    setError(null);

    const priceVal = Number(price) || 0;
    const stockVal = Number(stock) || 0;

    try {
      await productService.create({
        name: name.trim(),
        type,
        set: set.trim() || 'N/A',
        rarity: rarity.trim() || 'Common',
        price: priceVal,
        stock: stockVal,
        imageUrl: imageUrl.trim() || 'https://images.unsplash.com/photo-1613771404721-1f92d799e49f?q=80&w=800&auto=format&fit=crop',
        description: description.trim()
      });

      // Reset form
      setName('');
      setType('single');
      setSet('');
      setRarity('');
      setPrice('');
      setStock('');
      setImageUrl('');
      setDescription('');
      
      onProductAdded();
      onClose();
    } catch (e: any) {
      setError(e.message || "An error occurred while creating the listing.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] bg-surface/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      >
        <motion.div 
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.95 }}
          className="glass-card max-w-lg w-full p-6 sm:p-8 relative bg-zinc-900 border border-white/10 rounded-3xl shrink-0"
        >
          <button 
            type="button"
            onClick={onClose} 
            className="absolute top-4 right-4 p-2 ring-1 ring-white/10 bg-white/5 rounded-full hover:bg-white/10 transition-colors text-muted hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-3 mb-6">
            <ShieldPlus className="text-brand w-6 h-6 animate-pulse" />
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight font-mono text-white">Add Shop Listing</h2>
              <p className="text-[10px] uppercase font-mono tracking-widest text-muted">Create a New Product Card</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-mono">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Product Name</label>
              <input 
                type="text" 
                placeholder="e.g. Venusaur ex - 198/165" 
                required
                className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                value={name}
                onChange={e => setName(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Product Type</label>
                <select 
                  className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 px-4 rounded-xl cursor-pointer"
                  value={type}
                  onChange={e => setType(e.target.value as ProductType)}
                  disabled={submitting}
                >
                  <option value="single">Single Card</option>
                  <option value="pack">Booster Pack</option>
                  <option value="box">Booster Box</option>
                </select>
              </div>

              <div>
                <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Set / Expansion</label>
                <input 
                  type="text" 
                  placeholder="e.g. Scarlet & Violet 151" 
                  required
                  className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                  value={set}
                  onChange={e => setSet(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-1">
                <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Price (KDPEZO)</label>
                <input 
                  type="number" 
                  min="0" 
                  step="0.01" 
                  placeholder="150" 
                  required
                  className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                  value={price}
                  onChange={e => setPrice(e.target.value === '' ? '' : Number(e.target.value))}
                  disabled={submitting}
                />
              </div>

              <div className="col-span-1">
                <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Stock</label>
                <input 
                  type="number" 
                  min="0" 
                  placeholder="10" 
                  required
                  className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                  value={stock}
                  onChange={e => setStock(e.target.value === '' ? '' : Number(e.target.value))}
                  disabled={submitting}
                />
              </div>

              <div className="col-span-1">
                <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Rarity</label>
                <input 
                  type="text" 
                  placeholder="e.g. Ultra Rare" 
                  className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                  value={rarity}
                  onChange={e => setRarity(e.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Image URL</label>
              <input 
                type="url" 
                placeholder="https://images.unsplash.com/..." 
                className="input-field w-full h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Description</label>
              <textarea 
                placeholder="Briefly describe the product condition or content..." 
                className="input-field w-full h-20 text-xs font-sans text-white bg-black/40 border border-white/5 placeholder-muted-foreground p-3 rounded-xl resize-none"
                value={description}
                onChange={e => setDescription(e.target.value)}
                disabled={submitting}
              />
            </div>

            <button 
              type="submit" 
              disabled={submitting}
              className="btn-primary w-full h-12 uppercase font-bold tracking-widest text-xs rounded-xl flex items-center justify-center gap-2 mt-4"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Publish Shop Listing"
              )}
            </button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
