import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Coins, 
  Volume2, 
  VolumeX, 
  Plus, 
  Trash2, 
  Info, 
  Disc, 
  Gift, 
  RefreshCw, 
  HelpCircle, 
  CheckCircle,
  Award
} from 'lucide-react';
import { wheelService } from '../services/storeService';
import { cn } from '../lib/utils';
import { toast } from '../components/ToastContainer';

interface WheelOfFortunePageProps {
  currentUser: any;
  userProfile: any;
  onRefreshProfile: () => void;
}

export default function WheelOfFortunePage({ currentUser, userProfile, onRefreshProfile }: WheelOfFortunePageProps) {
  const [prizes, setPrizes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [wonPrize, setWonPrize] = useState<any | null>(null);
  const [spinCost, setSpinCost] = useState(150); // Default cost
  
  // Audios Toggle
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Admin Section controls
  const [isAdmin, setIsAdmin] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    imageUrl: '',
    rarity: 'Ultra Rare',
    weight: 20,
    description: ''
  });

  // Default Preset Prizes if DB is completely clean
  const presetOptions = [
    { name: 'Charizard Ultra Premium Box', imageUrl: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&auto=format&fit=crop&q=60', rarity: 'Golden Premium', weight: 5, description: 'Mega chase ultimate edition collection pack!' },
    { name: 'Mewtwo Crown Zenith Booster', imageUrl: 'https://images.unsplash.com/photo-1613771404724-17c245a03452?w=400&auto=format&fit=crop&q=60', rarity: 'Legendary Pack', weight: 15, description: '10 authentic booster expansion cards inside!' },
    { name: 'Paldean Fates Booster Pack', imageUrl: 'https://images.unsplash.com/photo-1627856013091-fed6e4e30025?w=400&auto=format&fit=crop&q=60', rarity: 'Holographic Pack', weight: 30, description: 'Chasing the iconic Shiny Charizard ex.' },
    { name: 'Trainer Gallery Mystery Promo', imageUrl: 'https://images.unsplash.com/photo-1655635643532-fa9ba2648cbe?w=400&auto=format&fit=crop&q=60', rarity: 'Exclusive Promo', weight: 25, description: 'Mystery Full Art holo trainer collectible wrapper card.' },
    { name: '100 Bonus KDPEZO Coins', imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&auto=format&fit=crop&q=60', rarity: 'Currency Pack', weight: 50, description: 'Direct KDPEZO gold coin reimbursement voucher!' },
    { name: 'Obsidian Flames Blister Pack', imageUrl: 'https://images.unsplash.com/photo-1544654803-b69140b285a1?w=400&auto=format&fit=crop&q=60', rarity: 'Booster Pack', weight: 45, description: 'Single blister booster with gorgeous silver framing.' }
  ];

  // Wheel angular state
  const [wheelRotation, setWheelRotation] = useState(0);
  const wheelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsAdmin(userProfile?.role === 'admin');
  }, [userProfile]);

  const loadPrizes = async () => {
    setLoading(true);
    try {
      const dbPrizes = await wheelService.getPrizes();
      if (dbPrizes && dbPrizes.length > 0) {
        setPrizes(dbPrizes);
      } else {
        // If empty, initialize preset options directly so there is immediate luxury content
        setPrizes(presetOptions.map((p, idx) => ({ id: `preset-${idx}`, ...p })));
      }
    } catch (e) {
      console.error("Failed to load wheel prizes", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrizes();
  }, []);

  // Web Audio Synthesizer sound generator for ticks and wins
  const playSound = (type: 'tick' | 'win' | 'lost' | 'click') => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'tick') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      } else if (type === 'win') {
        // Glorious Chime sequence!
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.2); // G5
        osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.3); // C6
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } else if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.start();
        osc.stop(ctx.currentTime + 0.08);
      }
    } catch (e) {
      console.warn("Web Audio Context disabled on user activity limits:", e);
    }
  };

  const handleAddPrize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.imageUrl) {
      alert("Please provide/validate segment prize name and direct artwork URL.");
      return;
    }

    try {
      playSound('click');
      const isPresetId = prizes.some(p => p.id.startsWith('preset-'));
      
      // If db of prizes had only preset items, and we add first actual firebase doc, 
      // replace the presets list so database is AUTHORITATIVE.
      const currentRawPrizes = isPresetId ? [] : [...prizes];

      const newId = await wheelService.addPrize({
        name: form.name,
        imageUrl: form.imageUrl,
        rarity: form.rarity,
        weight: Number(form.weight) || 10,
        description: form.description || 'Premium single or booster rewards raffle slot.'
      });

      if (newId) {
        setForm({
          name: '',
          imageUrl: '',
          rarity: 'Ultra Rare',
          weight: 20,
          description: ''
        });
        setIsFormOpen(false);
        loadPrizes();
        playSound('win');
      }
    } catch (error: any) {
      alert("Error adding item to pool ledger: " + error.message);
    }
  };

  const handleDeletePrize = async (id: string) => {
    if (id.startsWith('preset-')) {
      alert("Can only remove custom-uploaded rewards. Default preset sectors are built-in templates!");
      return;
    }

    const confirmDel = await toast.confirm("Are you sure you want to retract this sector from the wheel's prize registry?", {
      type: 'danger',
      title: 'Retract Sector Reward',
      confirmText: 'Retract Sector',
      cancelText: 'Retain Sector'
    });
    if (!confirmDel) return;

    try {
      playSound('click');
      await wheelService.deletePrize(id);
      loadPrizes();
    } catch (e: any) {
      alert("Fail: " + e.message);
    }
  };

  // Safe weighted prize selector
  const pickWeightedPrize = () => {
    if (prizes.length === 0) return null;
    
    const totalWeight = prizes.reduce((acc, curr) => acc + (curr.weight || 10), 0);
    let rand = Math.random() * totalWeight;
    
    for (let i = 0; i < prizes.length; i++) {
      const pWeight = prizes[i].weight || 10;
      if (rand < pWeight) {
        return { prize: prizes[i], index: i };
      }
      rand -= pWeight;
    }
    
    return { prize: prizes[0], index: 0 };
  };

  const handleSpin = async () => {
    if (!currentUser) {
      alert("Please authenticate or sign to purchase spin trials!");
      return;
    }

    if (userProfile?.role === 'admin') {
      alert("Admins are restricted from spinning the wheel.");
      return;
    }

    if (prizes.length === 0) {
      alert("No active prize slots specified in the lottery system.");
      return;
    }

    const currentBalance = userProfile?.kdpezoBalance || 0;
    if (currentBalance < spinCost) {
      alert(`Insufficient gold stock! The Wheel of Fortune costs ${spinCost} KDPEZO. Your profile contains ${currentBalance} KDPEZO.`);
      return;
    }

    if (spinning) return;
    setSpinning(true);
    setWonPrize(null);

    // Pick target prize according to probability distribution weights
    const selection = pickWeightedPrize();
    if (!selection) {
      setSpinning(false);
      return;
    }

    const { prize, index } = selection;
    const sectorAngle = 360 / prizes.length;
    
    // Rotate multiple full cycles and land precisely in the selected sector's arc
    const targetSectorCenterAngle = 360 - (index * sectorAngle + sectorAngle / 2);
    const addedCycles = 5 + Math.floor(Math.random() * 3); // 5 to 7 full circles
    const finalRotation = wheelRotation + (addedCycles * 360) + targetSectorCenterAngle - (wheelRotation % 360);

    setWheelRotation(finalRotation);

    // Ticking audio feel
    let currentTickAngle = wheelRotation;
    const ticksCount = 28;
    for (let i = 1; i <= ticksCount; i++) {
      setTimeout(() => {
        if (soundEnabled) {
          playSound('tick');
        }
      }, (i * i * 14)); // Decelerating ticking pattern
    }

    // Wait for the rotation animation transition to complete
    setTimeout(async () => {
      try {
        const success = await wheelService.spinWheel(currentUser.uid, spinCost, prize);
        if (success) {
          setWonPrize(prize);
          playSound('win');
          onRefreshProfile();
        } else {
          alert("Internal balance update failed. Spin refunded.");
        }
      } catch (err: any) {
        alert("Transaction error: " + err.message);
      } finally {
        setSpinning(false);
      }
    }, 4500); // Wait 4.5 seconds corresponding to CSS transition ease-out
  };

  return (
    <div className="min-h-screen bg-surface pt-32 pb-32 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Title Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <div className="flex items-center gap-2 text-[10px] text-brand font-black uppercase tracking-widest font-mono mb-2">
              <Sparkles className="w-4.5 h-4.5 text-yellow-400 animate-spin" /> Gamified Loot Treasury
            </div>
            <h1 className="text-5xl md:text-7xl font-black uppercase tracking-tight italic leading-none">
              WHEEL OF <span className="text-brand">FORTUNE</span>
            </h1>
            <p className="text-muted text-sm mt-3 max-w-xl">
              Stake your hard-earned <span className="text-yellow-400 font-bold">KDPEZO</span> coins to turn the dial! Chase booster packs, premium bundle box sets, exclusive promos, or bonus refunds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                playSound('click');
              }}
              className="p-3 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 text-muted hover:text-white transition-all uppercase tracking-widest text-[9px] font-bold flex items-center gap-2 select-none"
            >
              {soundEnabled ? (
                <><Volume2 className="w-3.5 h-3.5 text-brand" /> Wheel Audio Active</>
              ) : (
                <><VolumeX className="w-3.5 h-3.5" /> Wheel Audio Paused</>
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

        {/* Admin Sector Spawner Panel */}
        {isAdmin && (
          <div className="bg-amber-500/[0.02] border border-amber-500/10 rounded-3xl p-6 mb-12 relative overflow-hidden keep-dark">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 filter blur-3xl pointer-events-none" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-yellow-400 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black uppercase italic tracking-tight text-white">Wheel Prize Sector Registrar</h3>
                  <p className="text-xs text-muted">Create rewards with probability density weighting. Lower weight values represent strict hyper-rarity chase slots.</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3.5 self-start sm:self-center">
                {/* Cost configuration input */}
                <div className="flex items-center gap-2 bg-black/40 border border-white/15 rounded-xl px-3 py-1.5">
                  <span className="text-[9px] font-bold text-muted uppercase">Spin Price:</span>
                  <input 
                    type="number" 
                    min="1"
                    max="10000"
                    className="w-16 bg-transparent text-yellow-400 font-mono font-bold text-xs text-center border-b border-yellow-400/20 focus:outline-none"
                    value={spinCost}
                    onChange={(e) => setSpinCost(Math.max(1, Number(e.target.value)))}
                  />
                  <span className="text-[8px] font-mono text-muted">KDPZ</span>
                </div>

                <button 
                  onClick={() => {
                    setIsFormOpen(!isFormOpen);
                    playSound('click');
                  }}
                  className="btn-primary bg-amber-500 hover:bg-amber-600 border-amber-400 font-bold uppercase tracking-widest text-[10px] px-4 py-2.5 flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" /> {isFormOpen ? "Hide Registrar Form" : "Inscribe Sector Reward"}
                </button>
              </div>
            </div>

            <AnimatePresence>
              {isFormOpen && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddPrize}
                  className="mt-6 border-t border-white/5 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Prize or Booster Title Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Paradox Rift Booster Pack Box"
                        className="input-field w-full h-11 text-sm uppercase tracking-widest"
                        value={form.name}
                        onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                        required
                      />
                    </div>

                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Image Visual URL</label>
                      <input 
                        type="url" 
                        placeholder="https://images.unsplash.com/..."
                        className="input-field w-full h-11 text-xs"
                        value={form.imageUrl}
                        onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Label Class / Rarity Tier</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Ultra Rare Pack / Promo Gold"
                          className="input-field w-full h-11 text-xs uppercase"
                          value={form.rarity}
                          onChange={e => setForm(p => ({ ...p, rarity: e.target.value }))}
                          required
                        />
                      </div>

                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black flex items-center gap-1">
                          Probability Weight <HelpCircle className="w-3 h-3 text-brand" />
                        </label>
                        <input 
                          type="number" 
                          min="1"
                          max="200"
                          title="10 = very hard chase, 100 = common gift slot"
                          className="input-field w-full h-11 text-sm font-mono text-center"
                          value={form.weight}
                          onChange={e => setForm(p => ({ ...p, weight: Number(e.target.value) }))}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 flex flex-col justify-between">
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-black">Collectible Description Note</label>
                      <textarea 
                        rows={3}
                        placeholder="Incribe specific instructions regarding fulfillment or items contents info..."
                        className="input-field w-full p-3 text-xs uppercase"
                        value={form.description}
                        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                      />
                    </div>

                    <button 
                      type="submit" 
                      className="btn-primary w-full h-12 uppercase tracking-widest text-xs font-black bg-amber-500 hover:bg-amber-600 border-amber-400"
                    >
                      Legislate Sector into Wheel of Fortune
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Master Wheel & Sector Ledger Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Wheel Frame Visualizer Division */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center relative">
            
            {/* Ambient Spinning background shadows */}
            <div className={cn(
              "absolute w-[290px] h-[290px] sm:w-[360px] sm:h-[360px] md:w-[480px] md:h-[480px] rounded-full filter blur-2xl sm:blur-3xl pointer-events-none transition-all duration-1000",
              spinning
                ? "bg-gradient-to-tr from-brand/40 to-rose-500/40 opacity-100 scale-110 animate-pulse"
                : "bg-brand/20 dark:bg-brand/10 opacity-70 scale-100"
            )} />

            {/* Selector Pointer Arrow Pin */}
            <div className="absolute top-[10px] z-30 flex flex-col items-center">
              <div className="w-0 h-0 border-l-[12px] sm:border-l-[16px] border-l-transparent border-r-[12px] sm:border-r-[16px] border-r-transparent border-t-[24px] sm:border-t-[32px] border-t-yellow-400 drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]" />
              <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 bg-yellow-500 rounded-full -mt-1 border border-black/40 shadow" />
            </div>

            {/* Wheel container wrapper */}
            <div className={cn(
              "w-[270px] h-[270px] sm:w-[340px] sm:h-[340px] md:w-[460px] md:h-[460px] rounded-full border-[6px] sm:border-[10px] border-zinc-950 relative flex items-center justify-center p-1 bg-zinc-900 overflow-hidden transition-all duration-700 keep-dark",
              spinning 
                ? "shadow-[0_0_45px_rgba(239,68,68,0.5)] ring-4 sm:ring-8 ring-brand/35 scale-[1.02] animate-pulse" 
                : "shadow-[0_0_20px_rgba(239,68,68,0.15)] shadow-[0_15px_35px_rgba(0,0,0,0.85)] ring-2 sm:ring-4 ring-white/10"
            )}>
              
              <div 
                ref={wheelRef}
                style={{ 
                  transform: `rotate(${wheelRotation}deg)`,
                  transition: spinning ? 'transform 4.5s cubic-bezier(0.18, 0.9, 0.22, 1.01)' : 'none'
                }}
                className="w-full h-full rounded-full relative overflow-hidden flex items-center justify-center"
              >
                {/* SVG Pizza segment rendering */}
                <svg viewBox="0 0 400 400" className="w-[100%] h-[100%] select-none pointer-events-none font-sans">
                  <defs>
                    <radialGradient id="ringglow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#18181b" />
                      <stop offset="85%" stopColor="#09090b" />
                      <stop offset="100%" stopColor="#27272a" />
                    </radialGradient>
                  </defs>
                  
                  <circle cx="200" cy="200" r="198" fill="url(#ringglow)" />

                  {/* Sector slices */}
                  {prizes.map((p, idx) => {
                    const count = prizes.length;
                    const size = 360 / count;
                    const startAngle = idx * size;
                    const endAngle = (idx + 1) * size;
                    
                    // Convert polar coordinates to Cartesian for SVG path
                    const rad = Math.PI / 180;
                    const x1 = 200 + 190 * Math.sin(startAngle * rad);
                    const y1 = 200 - 190 * Math.cos(startAngle * rad);
                    const x2 = 200 + 190 * Math.sin(endAngle * rad);
                    const y2 = 200 - 190 * Math.cos(endAngle * rad);
                    
                    // Large arc flag is 0 if angle is less than 180
                    const largeArc = size > 180 ? 1 : 0;
                    const path = `M 200 200 L ${x1} ${y1} A 190 190 0 ${largeArc} 1 ${x2} ${y2} Z`;
                    
                    // Alternative warm color palettes to make the interface distinctive
                    const colorSlices = [
                      '#e11d48', // rose
                      '#d97706', // amber
                      '#059669', // emerald
                      '#2563eb', // blue
                      '#7c3aed', // violet
                      '#0891b2', // cyan
                      '#4f46e5', // indigo
                      '#db2777'  // pink
                    ];
                    const fillHex = colorSlices[idx % colorSlices.length];

                    // Angle for vertical-looking prize text
                    const midAngle = startAngle + size / 2;
                    const textAngleString = `rotate(${midAngle - 90} 200 200)`;

                    return (
                      <g key={p.id}>
                        <path 
                          d={path} 
                          fill={fillHex} 
                          fillOpacity={0.15} 
                          stroke="#ffffff" 
                          strokeWidth={1.5}
                          strokeOpacity={idx === 0 ? 0.4 : 0.15}
                        />

                        {/* Direct line segment delimiter */}
                        <line x1="200" y1="200" x2={x2} y2={y2} stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1} />
                        
                        {/* Text Label rendering aligned into sector */}
                        <text
                          x={310}
                          y={200}
                          transform={textAngleString}
                          textAnchor="end"
                          className="font-mono text-[9px] font-black uppercase text-white fill-current tracking-widest"
                          letterSpacing="1"
                        >
                          {p.name.length > 20 ? p.name.slice(0, 18) + '..' : p.name}
                        </text>

                        {/* Absolute bullet light indicator ring */}
                        <circle cx={x2} cy={y2} r="3" fill="#fbbf24" fillOpacity={0.8} />
                      </g>
                    );
                  })}
                </svg>

                {/* Inner Metallic Center Hub */}
                <div className="absolute w-24 h-24 bg-gradient-to-tr from-zinc-950 via-zinc-800 to-zinc-950 rounded-full border-4 border-zinc-900 shadow-[0_6px_15px_rgba(0,0,0,0.8)] flex items-center justify-center z-15">
                  <div className="w-16 h-16 rounded-full bg-black/40 border border-white/5 flex flex-col items-center justify-center text-center">
                    <Disc className={cn("w-6 h-6 text-brand", spinning && "animate-spin")} />
                    <span className="text-[7px] font-mono font-bold text-muted uppercase">STAKE RAFFLE</span>
                  </div>
                </div>
              </div>

            </div>

            {/* Launch Spin Trigger Trigger Button */}
            <div className="mt-8 flex flex-col items-center">
              <button 
                onClick={handleSpin}
                disabled={isAdmin || spinning || (prizes.length === 0)}
                className={cn(
                  "px-10 h-16 rounded-2xl font-black uppercase italic tracking-widest text-sm flex items-center gap-3.5 shadow-2xl transition-all scale-100 hover:scale-[1.04] active:scale-[0.98] select-none cursor-pointer border",
                  (spinning || isAdmin)
                    ? "bg-zinc-800 text-muted/60 border-white/5 pointer-events-none animate-pulse" 
                    : "bg-gradient-to-r from-brand to-rose-500 hover:from-white hover:to-white text-surface hover:text-black border-brand/50 font-black"
                )}
              >
                <RefreshCw className={cn("w-5 h-5 text-white-force", spinning && "animate-spin")} />
                <span className="text-white-force">
                  {isAdmin ? "ADMIN CONTROL RESTRICTED" : spinning ? "TUNING MAGNETS..." : `SPIN DIAL FOR ${spinCost} KDPZ`}
                </span>
              </button>
              
              <span className="text-[10px] text-muted uppercase font-mono tracking-wider mt-3.5">
                {spinning ? "Wait for alignment..." : "Result immediately registered on ledger"}
              </span>
            </div>

          </div>

          {/* Sector Prize Pool Info Display */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 bg-black/40 border border-white/5 rounded-3xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 bg-brand/5 rounded-full filter blur-md pointer-events-none" />
              
              <h3 className="text-xl font-black uppercase italic tracking-tight text-white mb-4 flex items-center gap-2">
                <Gift className="w-5 h-5 text-brand" /> Wheel Slice Weighting Ledger ({prizes.length})
              </h3>
              
              <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
                {prizes.map((p, pIndex) => {
                  const total = prizes.reduce((s, curr) => s + (curr.weight || 10), 0);
                  const probability = total > 0 ? (((p.weight || 10) / total) * 100).toFixed(1) : '0';

                  return (
                    <div 
                      key={p.id} 
                      className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 hover:border-white/10 rounded-xl transition-all"
                    >
                      <div className="flex items-center gap-3 max-w-[70%]">
                        <img 
                          src={p.imageUrl} 
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 object-cover rounded-lg border border-white/10"
                          alt={p.name}
                        />
                        <div>
                          <h4 className="text-xs font-black text-white uppercase truncate">{p.name}</h4>
                          <span className="text-[8px] uppercase tracking-widest text-muted font-bold font-mono block mt-0.5">{p.rarity}</span>
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-4">
                        <div className="flex flex-col items-end">
                          <span className="text-xs font-mono font-bold text-yellow-400">{probability}% Chance</span>
                          <span className="text-[8px] uppercase text-muted font-black tracking-wider block">Est. Weight: {p.weight}</span>
                        </div>

                        {isAdmin && (
                          <button
                            onClick={() => handleDeletePrize(p.id)}
                            className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-lg border border-red-500/15"
                            title="Retract Item from dial register"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="h-px bg-white/5 w-full my-4" />
              
              <div className="flex items-center gap-2 text-[10px] text-muted select-none">
                <Info className="w-4 h-4 text-brand flex-shrink-0" />
                <p className="font-mono uppercase tracking-wide">
                  Chances represent actual mathematical probability based on preset sector index weights! Spin results logged in Order History.
                </p>
              </div>

            </div>
          </div>

        </div>

      </div>

      {/* Won Prize Success modal overlay */}
      <AnimatePresence>
        {wonPrize && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-zinc-950/90 flex items-center justify-center p-6 z-[999] backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="max-w-md w-full bg-zinc-900 border border-yellow-500/30 rounded-3xl p-6 shadow-[0_24px_60px_rgba(251,189,36,0.15)] overflow-hidden relative text-center"
            >
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-yellow-400 via-brand to-rose-500" />
              
              <div className="w-16 h-16 rounded-full bg-yellow-400/10 border border-yellow-400/20 text-yellow-400 flex items-center justify-center mx-auto mb-4 animate-bounce">
                <Sparkles className="w-7 h-7" />
              </div>

              <span className="text-[10px] font-black uppercase text-brand tracking-widest font-mono">CONGRATULATIONS REVELER</span>
              <h2 className="text-3xl font-black italic uppercase text-white mt-1 leading-tight tracking-tight">YOU SPIN AND WON!</h2>
              
              <div className="my-6 aspect-[4/3] w-full max-w-[240px] mx-auto rounded-2xl overflow-hidden border border-white/10 shadow-inner relative flex items-center justify-center bg-black/40">
                <img 
                  src={wonPrize.imageUrl} 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover" 
                  alt={wonPrize.name}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pt-6 text-center">
                  <span className="text-[10px] font-mono font-bold text-yellow-400 uppercase tracking-widest block">{wonPrize.rarity}</span>
                </div>
              </div>

              <h4 className="text-lg font-black uppercase tracking-tight text-white">{wonPrize.name}</h4>
              <p className="text-xs text-muted max-w-sm mx-auto mt-2 font-mono uppercase">
                {wonPrize.description || 'Secured safely inside fulfillment list orders file! Check past actions.'}
              </p>

              <button
                onClick={() => {
                  setWonPrize(null);
                  playSound('click');
                }}
                className="mt-8 btn-primary bg-yellow-400 hover:bg-yellow-500 border-yellow-300 text-black w-full h-12 uppercase tracking-widest text-xs font-black"
              >
                Inscribe Claim Voucher
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
