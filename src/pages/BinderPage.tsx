import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Plus, 
  Sparkles, 
  Tag, 
  Flame, 
  Droplet, 
  Leaf, 
  Zap, 
  Wind, 
  ShieldAlert, 
  Award, 
  Layers, 
  Coins, 
  Volume2, 
  VolumeX, 
  BadgeCheck, 
  ShoppingBag,
  Info,
  Trash2,
  Edit
} from 'lucide-react';
import { binderService, userService } from '../services/storeService';
import { cn, formatCurrency } from '../lib/utils';
import { toast } from '../components/ToastContainer';

interface BinderPageProps {
  currentUser: any;
  userProfile: any;
  onRefreshProfile: () => void;
}

export default function BinderPage({ currentUser, userProfile, onRefreshProfile }: BinderPageProps) {
  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  
  // Controls & Filters states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedElement, setSelectedElement] = useState('All');
  const [selectedPack, setSelectedPack] = useState('All');
  const [selectedRarity, setSelectedRarity] = useState('All');
  
  // Sound
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Admin section state
  const [isAdmin, setIsAdmin] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [form, setForm] = useState({
    cardName: '',
    imageUrl: '',
    price: 150,
    rarity: 'Ultra Rare',
    set: 'Stellar Crown',
    elementType: 'Fire',
    stock: 5,
    description: ''
  });

  // Preset Template Quick Selects for ease-of use
  const cardTemplateImages = [
    { name: 'Charizard ex Obsidian', url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&auto=format&fit=crop&q=60', elementType: 'Fire', set: 'Obsidian Flames', rarity: 'Secret Rare' },
    { name: 'Mewtwo Secret VSTAR', url: 'https://images.unsplash.com/photo-1613771404724-17c245a03452?w=400&auto=format&fit=crop&q=60', elementType: 'Psychic', set: 'Crown Zenith', rarity: 'Ultra Rare' },
    { name: 'Ancient Mew Gold Leaf', url: 'https://images.unsplash.com/photo-1627856013091-fed6e4e30025?w=400&auto=format&fit=crop&q=60', elementType: 'Psychic', set: 'Promo Edition', rarity: 'Retro Foil' },
    { name: 'Gold Star Umbreon', url: 'https://images.unsplash.com/photo-1655635643532-fa9ba2648cbe?w=400&auto=format&fit=crop&q=60', elementType: 'Dark', set: 'Celebrations', rarity: 'Classic Collection' }
  ];

  const elementTypes = [
    'All', 'Fire', 'Water', 'Grass', 'Psychic', 'Lightning', 'Dark', 'Metal', 'Dragon', 'Colorless'
  ];

  useEffect(() => {
    setIsAdmin(userProfile?.role === 'admin');
  }, [userProfile]);

  const loadBinderCards = async () => {
    setLoading(true);
    try {
      const dbCards = await binderService.getAll();
      if (dbCards) {
        setCards(dbCards);
      }
    } catch (e) {
      console.error("Failed to load binder cards", e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    const isConfirmed = await toast.confirm("Are you sure you want to permanently delete this card from the binder?", {
      type: 'danger',
      title: 'Delete Exhibit Confirmation',
      confirmText: 'Confirm Deletion',
      cancelText: 'Retain Exhibit'
    });
    if (!isConfirmed) return;
    try {
      await binderService.delete(cardId);
      await loadBinderCards();
    } catch (err: any) {
      alert("Failed to delete binder card: " + err.message);
    }
  };

  useEffect(() => {
    loadBinderCards();
  }, []);

  // Filter lists automatically built from db
  const packsList = useMemo(() => {
    const list = new Set(cards.map(c => c.set).filter(Boolean));
    return ['All', ...Array.from(list)];
  }, [cards]);

  const raritiesList = useMemo(() => {
    const list = new Set(cards.map(c => c.rarity).filter(Boolean));
    return ['All', ...Array.from(list)];
  }, [cards]);

  // Apply filters
  const filteredCards = useMemo(() => {
    return cards.filter(card => {
      const matchesSearch = card.cardName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesElement = selectedElement === 'All' || card.elementType === selectedElement;
      const matchesPack = selectedPack === 'All' || card.set === selectedPack;
      const matchesRarity = selectedRarity === 'All' || card.rarity === selectedRarity;
      return matchesSearch && matchesElement && matchesPack && matchesRarity;
    });
  }, [cards, searchQuery, selectedElement, selectedPack, selectedRarity]);

  // Web Audio Synthesizer sound generator
  const playChime = (type: 'buy' | 'success' | 'error' | 'click') => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'buy') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      } else if (type === 'success') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.setValueAtTime(1318.51, ctx.currentTime + 0.06); // E6
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start();
        osc.stop(ctx.currentTime + 0.1);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, ctx.currentTime);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    } catch (e) {
      console.warn("Web Audio handshakes disabled:", e);
    }
  };

  const handleStartEdit = (card: any) => {
    playChime('click');
    setEditingCardId(card.id);
    setForm({
      cardName: card.cardName,
      imageUrl: card.imageUrl,
      price: card.price,
      rarity: card.rarity,
      set: card.set,
      elementType: card.elementType || 'Colorless',
      stock: card.stock,
      description: card.description || ''
    });
    setIsFormOpen(true);
    window.scrollTo({ top: 120, behavior: 'smooth' });
  };

  const handlePostCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cardName || !form.imageUrl) {
      alert("Please enter a card name and select or provide an image URL.");
      return;
    }

    try {
      playChime('click');
      const cardData = {
        cardName: form.cardName,
        imageUrl: form.imageUrl,
        price: Number(form.price),
        rarity: form.rarity,
        set: form.set,
        elementType: form.elementType,
        stock: Number(form.stock),
        description: form.description || 'Rare collectible single from binder archive.'
      };

      if (editingCardId) {
        await binderService.update(editingCardId, cardData);
        setEditingCardId(null);
        alert("Listing updated successfully!");
      } else {
        await binderService.create(cardData);
        alert("Listing posted successfully!");
      }

      setForm({
        cardName: '',
        imageUrl: '',
        price: 150,
        rarity: 'Ultra Rare',
        set: 'Stellar Crown',
        elementType: 'Fire',
        stock: 5,
        description: ''
      });
      setIsFormOpen(false);
      loadBinderCards();
      playChime('success');
    } catch (error: any) {
      playChime('error');
      alert("Error saving card: " + error.message);
    }
  };

  const handleBuyCard = async (card: any) => {
    if (!currentUser) {
      playChime('error');
      alert("Please sign in or register to purchase cards!");
      return;
    }

    if (userProfile?.role === 'admin') {
      playChime('error');
      alert("Admins are restricted from purchasing binder cards.");
      return;
    }

    const currentBalance = userProfile?.kdpezoBalance || 0;
    if (currentBalance < card.price) {
      playChime('error');
      alert(`Insufficient balance! This card costs ${card.price} KDPEZO. You possess ${currentBalance} KDPEZO.`);
      return;
    }

    const confirmBuy = await toast.confirm(`Confirm purchase of ${card.cardName} for ${card.price} KDPEZO?`, {
      type: 'success',
      title: 'Authorize Binder Order',
      confirmText: 'Confirm Purchase',
      cancelText: 'Cancel'
    });
    if (!confirmBuy) return;

    setBuyingId(card.id);
    playChime('buy');
    try {
      const res = await binderService.buy(card.id, currentUser.uid, 1);
      if (res) {
        playChime('success');
        onRefreshProfile();
        loadBinderCards();
        alert(`SUCCESS! You successfully purchased ${card.cardName} from the Binder repository!`);
      }
    } catch (e: any) {
      playChime('error');
      alert("Error: " + e.message);
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-surface pt-32 pb-32">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Page Title Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-2 text-[10px] text-brand font-black uppercase tracking-widest font-mono mb-2">
              <Sparkles className="w-4.5 h-4.5 text-brand" /> Exclusive Vault Showcase
            </div>
            <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tight italic leading-none">
              THE BINDER <span className="text-white">VAULT</span>
            </h1>
            <p className="text-muted text-sm mt-3 max-w-xl">
              Unpack premium single cards direct from the collection treasury. Buy instantly using your <span className="text-yellow-400 font-bold">KDPEZO</span> coins at a verified fixed acquisition scale.
            </p>
          </div>

          {/* Sound, Balance & Status */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                playChime('click');
              }}
              className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 text-muted hover:text-white transition-all uppercase tracking-widest text-[9px] font-bold flex items-center gap-2 select-none"
            >
              {soundEnabled ? (
                <><Volume2 className="w-3.5 h-3.5 text-brand" /> Sound Synth Active</>
              ) : (
                <><VolumeX className="w-3.5 h-3.5" /> Synth Sounds Muted</>
              )}
            </button>

            {currentUser && (
              <div className="p-3.5 px-5 bg-gradient-to-r from-yellow-500/10 to-transparent border border-yellow-500/20 rounded-2xl flex flex-col justify-center">
                <span className="text-[8px] uppercase tracking-wider text-muted font-bold block mb-0.5">Your Spending Treasury</span>
                <span className="text-lg font-mono font-black text-yellow-400 flex items-center gap-1.5 leading-none">
                  <Coins className="w-5 h-5 text-yellow-400" />
                  {userProfile?.kdpezoBalance ?? 0} KDPEZO
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Admin Spawner Section */}
        {isAdmin && (
          <div className="bg-emerald-500/[0.02]/5 border border-emerald-500/10 rounded-3xl p-6 mb-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 filter blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase italic tracking-tight text-white">
                    {editingCardId ? `Modifying Exhibit` : "Binder Direct Stock Coordinator"}
                  </h3>
                  <p className="text-xs text-muted">
                    {editingCardId ? `Refinement of: ${form.cardName}` : "Post premium available singles for sale at high precision fixed-pricing tiering."}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => {
                  if (isFormOpen && editingCardId) {
                    setEditingCardId(null);
                    setForm({
                      cardName: '',
                      imageUrl: '',
                      price: 150,
                      rarity: 'Ultra Rare',
                      set: 'Stellar Crown',
                      elementType: 'Fire',
                      stock: 5,
                      description: ''
                    });
                  } else {
                    setIsFormOpen(!isFormOpen);
                  }
                  playChime('click');
                }}
                className="btn-primary bg-emerald-500 hover:bg-emerald-600 border-emerald-400 font-bold uppercase tracking-widest text-xs px-5 py-2.5 flex items-center gap-2 self-start sm:self-center"
              >
                <Plus className="w-4 h-4" /> {
                  editingCardId 
                    ? "Cancel Modifying" 
                    : isFormOpen 
                    ? "Shutdown Ledger Editor" 
                    : "Exhibit New Single"
                }
              </button>
            </div>

            <AnimatePresence>
              {isFormOpen && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handlePostCard}
                  className="mt-6 border-t border-white/5 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Predefined Artwork Presets (Avoid manually searching URLs)</label>
                      <div className="grid grid-cols-2 gap-2">
                        {cardTemplateImages.map((pt) => (
                          <button
                            key={pt.name}
                            type="button"
                            onClick={() => {
                              playChime('click');
                              setForm(p => ({ 
                                ...p, 
                                cardName: pt.name, 
                                imageUrl: pt.url,
                                elementType: pt.elementType,
                                set: pt.set,
                                rarity: pt.rarity
                              }));
                            }}
                            className={cn(
                              "p-2.5 rounded-xl text-[9px] text-left border uppercase tracking-wider transition-all leading-tight", 
                              form.cardName === pt.name 
                                ? "bg-emerald-500/20 border-emerald-400 text-white font-black shadow-inner" 
                                : "border-edge text-muted hover:border-white/20 hover:text-white"
                            )}
                          >
                            {pt.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Card Title / Nomenclature</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Shiny Charizard ex"
                        className="input-field w-full h-11 text-sm uppercase tracking-widest"
                        value={form.cardName}
                        onChange={e => setForm(p => ({ ...p, cardName: e.target.value }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Direct Artwork Image URL</label>
                      <input 
                        type="url" 
                        placeholder="https://images.unsplash.com/..."
                        className="input-field w-full h-11 text-xs"
                        value={form.imageUrl}
                        onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Element Type</label>
                        <select 
                          className="input-field w-full h-11 text-xs uppercase font-bold"
                          value={form.elementType}
                          onChange={e => setForm(p => ({ ...p, elementType: e.target.value }))}
                        >
                          {elementTypes.filter(el => el !== 'All').map(el => (
                            <option key={el} value={el}>{el}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Booster Pack Set</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Stellar Crown"
                          className="input-field w-full h-11 text-xs uppercase"
                          value={form.set}
                          onChange={e => setForm(p => ({ ...p, set: e.target.value }))}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Rarity Rank</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Secret Rare / Ultimate Foil"
                          className="input-field w-full h-11 text-xs uppercase"
                          value={form.rarity}
                          onChange={e => setForm(p => ({ ...p, rarity: e.target.value }))}
                          required
                        />
                      </div>

                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Stock</label>
                        <input 
                          type="number" 
                          min="1"
                          max="999"
                          className="input-field w-full h-11 text-sm font-mono text-center"
                          value={form.stock}
                          onChange={e => setForm(p => ({ ...p, stock: Number(e.target.value) }))}
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Verification Price (KDPEZO)</label>
                      <input 
                        type="number" 
                        min="1"
                        max="1000000"
                        className="input-field w-full h-11 text-sm font-mono font-bold text-yellow-400 bg-yellow-500/[0.02]"
                        value={form.price}
                        onChange={e => setForm(p => ({ ...p, price: Number(e.target.value) }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Collector Card Description</label>
                      <textarea 
                        rows={2}
                        placeholder="Brief notes from curators details..."
                        className="input-field w-full p-3 text-xs uppercase"
                        value={form.description}
                        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="btn-primary w-full h-12 uppercase tracking-widest text-xs font-black bg-emerald-500 hover:bg-emerald-600 border-emerald-400"
                    >
                      {editingCardId ? "Save Changes to Binder Exhibit" : "Authenticate and Post to Direct Sales Binder"}
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Dynamic Bento Box Filter Board */}
        <section className="mb-10 p-6 bg-black/40 border border-white/5 rounded-3xl shadow-xl flex flex-col gap-6">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4 justify-between">
            <div className="flex-grow max-w-xl relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input 
                type="text" 
                placeholder="PROBE CARDS BY TITLE IN DIRECT SALES LEDGER..."
                className="input-field w-full pl-11 h-12 text-xs tracking-widest uppercase"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <div className="flex flex-col gap-1 min-w-[130px]">
                <span className="text-[9px] uppercase tracking-wider text-muted font-mono ml-2">Element Type</span>
                <select 
                  value={selectedElement}
                  onChange={(e) => { setSelectedElement(e.target.value); playChime('click'); }}
                  className="input-field h-11 text-xs uppercase"
                >
                  {elementTypes.map(el => (
                    <option key={el} value={el}>{el} Class</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 min-w-[130px]">
                <span className="text-[9px] uppercase tracking-wider text-muted font-mono ml-2">Booster pack</span>
                <select 
                  value={selectedPack}
                  onChange={(e) => { setSelectedPack(e.target.value); playChime('click'); }}
                  className="input-field h-11 text-xs uppercase"
                >
                  {packsList.map(pack => (
                    <option key={pack} value={pack}>{pack}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 min-w-[130px]">
                <span className="text-[9px] uppercase tracking-wider text-muted font-mono ml-2">Rarity Scale</span>
                <select 
                  value={selectedRarity}
                  onChange={(e) => { setSelectedRarity(e.target.value); playChime('click'); }}
                  className="input-field h-11 text-xs uppercase"
                >
                  {raritiesList.map(rar => (
                    <option key={rar} value={rar}>{rar}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Binder Showcase Grid */}
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center space-y-4">
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
              className="w-10 h-10 border-2 border-brand border-t-transparent rounded-full"
            />
            <p className="text-xs text-muted font-mono uppercase tracking-widest">Interrogating binder archives...</p>
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="py-24 text-center space-y-4 max-w-md mx-auto opacity-70">
            <Layers className="w-16 h-16 text-muted-foreground mx-auto" />
            <h3 className="text-xl font-bold uppercase italic text-white">Direct Sales Ledger Empty</h3>
            <p className="text-xs text-muted leading-relaxed">
              No single cards fit this criteria at the moment. Apply alternative filters or await admin exhibit listings!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredCards.map((card) => {
                // Determine Element Color Icons For Authentic Feel
                let elementIcon = <Layers className="w-3.5 h-3.5 text-blue-400" />;
                let elementBgClass = "bg-blue-500/10 text-blue-400 border-blue-500/20";
                
                const lowerEl = card.elementType?.toLowerCase();
                if (lowerEl === 'fire') {
                  elementIcon = <Flame className="w-3.5 h-3.5 text-orange-400" />;
                  elementBgClass = "bg-orange-500/10 text-orange-400 border-orange-500/20";
                } else if (lowerEl === 'water') {
                  elementIcon = <Droplet className="w-3.5 h-3.5 text-cyan-400" />;
                  elementBgClass = "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
                } else if (lowerEl === 'grass') {
                  elementIcon = <Leaf className="w-3.5 h-3.5 text-emerald-400" />;
                  elementBgClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                } else if (lowerEl === 'lightning') {
                  elementIcon = <Zap className="w-3.5 h-3.5 text-yellow-400" />;
                  elementBgClass = "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
                } else if (lowerEl === 'wind' || lowerEl === 'colorless') {
                  elementIcon = <Wind className="w-3.5 h-3.5 text-slate-300" />;
                  elementBgClass = "bg-slate-300/10 text-slate-300 border-slate-300/20";
                } else if (lowerEl === 'dark' || lowerEl === 'psychic') {
                  elementIcon = <Sparkles className="w-3.5 h-3.5 text-pink-400" />;
                  elementBgClass = "bg-pink-500/10 text-pink-400 border-pink-500/20";
                }

                return (
                  <motion.div
                    key={card.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.2 }}
                    className="glass-card group overflow-hidden border border-white/10 hover:border-brand/40 flex flex-col h-full bg-surface"
                  >
                    {/* Visual Card Image container */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-black/40 border-b border-white/5 flex items-center justify-center">
                      <img 
                        src={card.imageUrl} 
                        referrerPolicy="no-referrer"
                        alt={card.cardName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 select-none pointer-events-none" 
                      />

                      {/* Filter Tag Badges overlay */}
                      <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                        <span className={cn("px-2.5 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider flex items-center gap-1.5", elementBgClass)}>
                          {elementIcon}
                          {card.elementType || 'Colorless'}
                        </span>
                        
                        <span className="bg-black/75 text-white border border-white/10 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wide">
                          {card.set || 'Direct Stock'}
                        </span>
                      </div>

                      {/* Stock overlay badge */}
                      <div className="absolute top-3 right-3">
                        <span className={cn(
                          "px-2.5 py-1 rounded-lg text-[9px] font-bold font-mono tracking-widest block border",
                          card.stock === 0 
                            ? "bg-red-500/20 border-red-500/30 text-red-400" 
                            : card.stock <= 2 
                            ? "bg-amber-500/20 border-amber-500/30 text-yellow-400"
                            : "bg-black/70 border-white/10 text-emerald-400"
                        )}>
                          {card.stock === 0 ? "OUT OF STOCK" : `${card.stock} ON HAND`}
                        </span>
                      </div>

                      {/* Gradient Ambient bottom shadow */}
                      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black to-transparent pointer-events-none" />
                      
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-10">
                        <span className="text-yellow-400 font-black tracking-tight text-lg drop-shadow font-mono">
                          {card.price} <span className="text-xs">KDPEZO</span>
                        </span>
                      </div>
                    </div>

                    {/* Metadata Content */}
                    <div className="p-5 flex-grow flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-muted mb-1 text-[9px] uppercase font-bold tracking-widest">
                          <Tag className="w-3 h-3 text-brand" />
                          {card.rarity || 'Ultra Rare'}
                        </div>
                        <h3 className="text-base font-black uppercase text-white tracking-tight leading-tight group-hover:text-brand transition-colors mb-2">
                          {card.cardName}
                        </h3>
                        <p className="text-[11px] text-muted-foreground leading-relaxed font-mono uppercase mb-4 h-12 overflow-hidden text-ellipsis line-clamp-3">
                          {card.description || 'Rare direct single exhibited from collection archives.'}
                        </p>
                      </div>

                      {/* Interaction Buy triggers */}
                      {isAdmin ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleStartEdit(card)}
                            className="h-11 justify-center rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-700 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-lg"
                          >
                            <Edit className="w-4 h-4 text-emerald-400" />
                            Modify
                          </button>
                          <button
                            onClick={() => handleDeleteCard(card.id)}
                            className="h-11 justify-center rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-1.5 bg-red-950/40 hover:bg-red-900 border border-red-500/35 hover:border-red-500 hover:text-white text-red-200 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-lg"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                            Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleBuyCard(card)}
                          disabled={buyingId === card.id || card.stock === 0}
                          className={cn(
                            "w-full h-11 justify-center rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 select-none group-active:scale-[0.98] transition-all cursor-pointer",
                            card.stock === 0
                              ? "bg-white/5 border border-white/10 text-muted/60 pointer-events-none"
                              : buyingId === card.id 
                              ? "bg-brand/40 border border-brand/50 text-white animate-pulse"
                              : "bg-white hover:bg-brand hover:text-surface text-black font-black border border-white"
                          )}
                        >
                          <ShoppingBag className="w-4 h-4" />
                          {card.stock === 0 
                            ? "SOLDOUT" 
                            : buyingId === card.id 
                            ? "SECURING SHIPMENT..." 
                            : `BUY FOR ${card.price} KDPEZO`
                          }
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Quick Help handshakes footer */}
        <div className="mt-16 flex items-center gap-3 p-4 bg-white/[0.02] border border-white/5 rounded-2xl max-w-2xl mx-auto">
          <Info className="w-5 h-5 text-brand" />
          <p className="text-[10px] text-muted uppercase tracking-wider font-mono">
            Direct Sales Binder bypasses conventional multi-agent auctions for collectors favoring direct, reliable acquisition. All items are physical single shipments logged securely in order accounts records list.
          </p>
        </div>

      </div>
    </div>
  );
}
