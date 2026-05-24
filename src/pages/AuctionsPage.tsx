import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Gavel, 
  Coins, 
  Clock, 
  User, 
  Crown, 
  Plus, 
  Sparkles, 
  Trophy, 
  AlertCircle,
  Gem,
  Award,
  Dice5,
  Volume2,
  VolumeX,
  Play,
  Check,
  Loader2,
  CreditCard,
  Wallet,
  Flame,
  Zap,
  TrendingUp,
  Shuffle,
  Smartphone,
  ChevronRight,
  Info,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import { Auction, UserProfile } from '../types';
import { auctionService, userService } from '../services/storeService';
import { cn, formatCurrency } from '../lib/utils';
import { toast } from '../components/ToastContainer';

interface AuctionsPageProps {
  currentUser: any;
  userProfile: UserProfile | null;
  onRefreshProfile: () => void;
}

interface CoinPackage {
  id: string;
  name: string;
  amount: number;
  price: number;
  bonus: string;
  badge?: string;
  popular?: boolean;
}

const COIN_PACKAGES: CoinPackage[] = [
  { id: 'start', name: 'Trainer Starter Pack', amount: 500, price: 4.99, bonus: '+0 Bonus' },
  { id: 'medium', name: 'Elite Collector Cache', amount: 1200, price: 9.99, bonus: '+100 Bonus Coins', popular: true, badge: 'Popular' },
  { id: 'heavy', name: 'Grandmaster Coin Set', amount: 3000, price: 19.99, bonus: '+500 Bonus Coins', badge: 'Best Value' },
  { id: 'whale', name: 'Champion Vault', amount: 8000, price: 49.99, bonus: '+1800 Bonus Coins', badge: 'Whale Deal' }
];

const RIVAL_NAMES = [
  'Gary Oak', 
  'Misty Waterflower', 
  'Brock Slate', 
  'Team Rocket Grunt', 
  'Professor Elm', 
  'Champion Cynthia', 
  'Trainer Red', 
  'Silver Rival'
];

export default function AuctionsPage({ currentUser, userProfile, onRefreshProfile }: AuctionsPageProps) {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [bidsByAuction, setBidsByAuction] = useState<{ [auctionId: string]: any[] }>({});
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  // User Bidding History states
  const [isBidsHistoryOpen, setIsBidsHistoryOpen] = useState(false);
  const [userBids, setUserBids] = useState<any[]>([]);
  const [loadingUserBids, setLoadingUserBids] = useState(false);

  // sound state (visual indicators/synthetic pitch sounds)
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Top Up Modal State
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<CoinPackage | null>(COIN_PACKAGES[1]);
  const [paymentMethod, setPaymentMethod] = useState<'ewallet' | 'bank' | null>('ewallet');
  const [subMethod, setSubMethod] = useState<string>('GCash');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [isProcessingTopUp, setIsProcessingTopUp] = useState(false);
  const [topUpStep, setTopUpStep] = useState<'select' | 'payment' | 'processing' | 'success'>('select');
  const [creditsAdded, setCreditsAdded] = useState(0);

  // Rival Auto Bot Competition Mode State
  const [botChallengersEnabled, setBotChallengersEnabled] = useState(true);
  const [botActionLog, setBotActionLog] = useState<string[]>([]);

  // Admin New Auction Form
  const [isAdmin, setIsAdmin] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState({
    cardName: '',
    imageUrl: '',
    set: '',
    rarity: 'Secret Rare',
    startingBid: 150,
    durationMinutes: 45
  });

  // Bidding states per auction
  const [customBids, setCustomBids] = useState<{ [key: string]: string }>({});
  const [biddingErrors, setBiddingErrors] = useState<{ [key: string]: string }>({});
  const [successBids, setSuccessBids] = useState<{ [key: string]: boolean }>({});
  const [vibratingCard, setVibratingCard] = useState<{ [key: string]: boolean }>({});

  const cardTemplateImages = [
    { name: 'Charizard ex Obsidian', url: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=400&auto=format&fit=crop&q=60' },
    { name: 'Mewtwo Secret VSTAR', url: 'https://images.unsplash.com/photo-1613771404724-17c245a03452?w=400&auto=format&fit=crop&q=60' },
    { name: 'Ancient Mew Gold Leaf', url: 'https://images.unsplash.com/photo-1627856013091-fed6e4e30025?w=400&auto=format&fit=crop&q=60' },
    { name: 'Gold Star Umbreon', url: 'https://images.unsplash.com/photo-1655635643532-fa9ba2648cbe?w=400&auto=format&fit=crop&q=60' }
  ];

  useEffect(() => {
    setIsAdmin(userProfile?.role === 'admin');
  }, [userProfile]);

  useEffect(() => {
    fetchAuctions();
    const interval = setInterval(() => {
      fetchAuctions();
    }, 8000); // refresh layout more aggressively for active feel
    
    const tickInterval = setInterval(() => {
      setTick(t => t + 1);
    }, 1000); // force dynamic clock re-rendering second-by-second
    
    return () => {
      clearInterval(interval);
      clearInterval(tickInterval);
    };
  }, []);

  // Back-end Rival simulation trigger
  // When bot challengers are enabled, check every few seconds if user was the highest bidder, 
  // and randomly place a competitive bid from a classic rival!
  useEffect(() => {
    if (!botChallengersEnabled || auctions.length === 0 || !currentUser) return;

    const timer = setTimeout(async () => {
      // Find an active auction where current highest bidder is the logged-in user
      const activeUserHighAuctions = auctions.filter(a => 
        a.status === 'active' && 
        Date.now() < a.endsAt &&
        a.highestBidderId === currentUser.uid
      );

      if (activeUserHighAuctions.length > 0) {
        // Roll chance for bot backfire challenge
        if (Math.random() < 0.45) {
          const targetedAuc = activeUserHighAuctions[Math.floor(Math.random() * activeUserHighAuctions.length)];
          const currentAmount = targetedAuc.currentBid;
          const randomIncrement = Math.floor(Math.random() * 3) === 0 ? 150 : (Math.floor(Math.random() * 2) === 0 ? 50 : 25);
          const nextBidAmount = currentAmount + randomIncrement;

          // Pick a classic rival trainer
          const rivalName = RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)];
          const rivalId = `bot_${rivalName.toLowerCase().replace(/\s+/g, '_')}`;

          try {
            // Place rival bid
            await auctionService.placeBid(targetedAuc.id, {
              amount: nextBidAmount,
              userId: rivalId,
              userName: `🔴 Rival ${rivalName}`
            });

            // Log activity
            addBotLog(`Rival ${rivalName} outbidded you on "${targetedAuc.cardName}" with ${nextBidAmount} KDPEZO!`);
            
            // Trigger outbid alarm sound
            playSynthSound('outbid');
            
            // Refresh
            fetchAuctions();
            onRefreshProfile();
            
            // Set brief shake vibration effect on the card
            setVibratingCard(prev => ({ ...prev, [targetedAuc.id]: true }));
            setTimeout(() => {
              setVibratingCard(prev => ({ ...prev, [targetedAuc.id]: false }));
            }, 800);
          } catch (e) {
            console.warn("Rival challenge failed background process: ", e);
          }
        }
      }
    }, 6000);

    return () => clearTimeout(timer);
  }, [auctions, botChallengersEnabled, currentUser]);

  const addBotLog = (msg: string) => {
    setBotActionLog(prev => [msg, ...prev.slice(0, 15)]);
  };

  const fetchAuctions = async () => {
    try {
      const data = await auctionService.getAll();
      if (data) {
        setAuctions(data as Auction[]);
        for (const auc of data) {
          const bids = await auctionService.getBidsForAuction(auc.id);
          if (bids) {
            setBidsByAuction(prev => ({ ...prev, [auc.id]: bids }));
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAuction = async (auctionId: string) => {
    const isConfirmed = await toast.confirm("Are you sure you want to permanently delete this auction listing?", {
      type: 'danger',
      title: 'Delete Auction Confirmation',
      confirmText: 'Confirm Deletion',
      cancelText: 'Retain Auction'
    });
    if (!isConfirmed) return;
    try {
      await auctionService.delete(auctionId);
      await fetchAuctions();
    } catch (err: any) {
      alert("Failed to delete auction: " + err.message);
    }
  };

  const fetchUserBids = async () => {
    if (!currentUser) return;
    setLoadingUserBids(true);
    try {
      const bids = await auctionService.getBidsForUser(currentUser.uid);
      if (bids) {
        setUserBids(bids);
      }
    } catch (e) {
      console.error("Error loading user bids", e);
    } finally {
      setLoadingUserBids(false);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchUserBids();
    } else {
      setUserBids([]);
    }
  }, [currentUser]);

  // Sound Synth Generator helper leveraging the browser's Web Audio API
  const playSynthSound = (type: 'bid' | 'coin' | 'claim' | 'outbid' | 'admin' | 'error') => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'bid') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      } else if (type === 'coin') {
        osc.type = 'triangle';
        // Elegant cash register slot double ding
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1); // A5
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } else if (type === 'claim') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(900, ctx.currentTime + 0.6);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
        osc.start();
        osc.stop(ctx.currentTime + 0.6);
      } else if (type === 'outbid') {
        // Red warning two-tone horn sound
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.setValueAtTime(330, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === 'admin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(261.63, ctx.currentTime); // C4
        osc.frequency.exponentialRampToValueAtTime(523.25, ctx.currentTime + 0.4); // C5
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } else if (type === 'error') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      }
    } catch (_) {}
  };

  const handlePostAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cardName || !form.imageUrl) {
      alert("Please fill complete details or click one of the preset card templates!");
      return;
    }
    try {
      const endsAt = Date.now() + (form.durationMinutes * 60 * 1000);
      const data = {
        cardName: form.cardName,
        imageUrl: form.imageUrl,
        set: form.set || 'Trainer Set',
        rarity: form.rarity,
        startingBid: Number(form.startingBid),
        endsAt
      };
      await auctionService.create(data);
      playSynthSound('admin');
      setForm({
        cardName: '',
        imageUrl: '',
        set: '',
        rarity: 'Secret Rare',
        startingBid: 150,
        durationMinutes: 45
      });
      setIsFormOpen(false);
      fetchAuctions();
    } catch (e: any) {
      alert("Error spawning auction: " + e.message);
    }
  };

  const handleBid = async (auctionId: string, amount: number) => {
    if (!currentUser || !userProfile) {
      playSynthSound('error');
      alert("Please sign in or register to place your bids!");
      return;
    }

    if (userProfile?.role === 'admin') {
      playSynthSound('error');
      alert("Admins are restricted from bidding on auctions.");
      return;
    }

    const auction = auctions.find(a => a.id === auctionId);
    if (!auction) return;

    if (auction.status === 'ended' || Date.now() > auction.endsAt) {
      playSynthSound('error');
      setBiddingErrors(prev => ({ ...prev, [auctionId]: "This bidding epoch is closed!" }));
      return;
    }

    const minimumRequired = auction.currentBid ? auction.currentBid + 10 : auction.startingBid;
    if (amount < minimumRequired) {
      playSynthSound('error');
      setBiddingErrors(prev => ({ ...prev, [auctionId]: `Bid must be at least ${minimumRequired} KDPEZO!` }));
      return;
    }

    const userBalance = userProfile.kdpezoBalance || 0;
    if (userBalance < amount) {
      playSynthSound('error');
      setBiddingErrors(prev => ({ ...prev, [auctionId]: "Incomplete wallet! Top up KDPEZO coins using your simulated E-wallet/Bank in the header." }));
      return;
    }

    // Placing bid
    try {
      setBiddingErrors(prev => ({ ...prev, [auctionId]: "" }));
      
      // Withdraw bid change directly
      await userService.updateBalance(currentUser.uid, -amount);

      // Refund previous bidder if any
      if (auction.highestBidderId && auction.highestBidderId !== currentUser.uid) {
        // Refund previous high bidder their bid value!
        await userService.updateBalance(auction.highestBidderId, auction.currentBid);
      }

      await auctionService.placeBid(auctionId, {
        amount,
        userId: currentUser.uid,
        userName: userProfile.name || 'Anonymous'
      });

      playSynthSound('bid');
      setSuccessBids(prev => ({ ...prev, [auctionId]: true }));
      setTimeout(() => {
        setSuccessBids(prev => ({ ...prev, [auctionId]: false }));
      }, 3000);

      onRefreshProfile();
      fetchAuctions();
      fetchUserBids();
    } catch (e: any) {
      playSynthSound('error');
      // Refund if error
      await userService.updateBalance(currentUser.uid, amount);
      setBiddingErrors(prev => ({ ...prev, [auctionId]: "Bid submission failed, please retry!" }));
    }
  };

  const handleClaim = async (auction: Auction) => {
    if (!currentUser) return;
    setClaiming(auction.id);
    playSynthSound('claim');
    try {
      await auctionService.finalizeAuction(auction.id, currentUser.uid);
      alert(`CONGRATULATIONS! You successfully claimed ${auction.cardName}! It's yours!`);
      fetchAuctions();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setClaiming(null);
    }
  };

  // Simulated Top Up execution
  const triggerTopUpCheckout = () => {
    if (!currentUser) {
      alert("Please log in to purchase KDPEZO coins.");
      return;
    }
    if (!selectedPack) return;
    
    // Switch to processing stage
    setTopUpStep('processing');
    playSynthSound('admin');
    
    // Simulate real bank/e-wallet backend handshakes
    let delay = 1200;
    setTimeout(() => {
      // Step: finalized transaction crediting
      userService.updateBalance(currentUser.uid, selectedPack.amount)
        .then(() => {
          setCreditsAdded(selectedPack.amount);
          setTopUpStep('success');
          playSynthSound('coin');
          onRefreshProfile();
        })
        .catch(err => {
          setTopUpStep('payment');
          alert("SIMULATION ERROR: Checkout handshakes failed. " + err.message);
        });
    }, delay);
  };

  // Computes card bid volume for Temperature rating UI
  const getAuctionHeatLevel = (bidsCount: number) => {
    if (bidsCount >= 8) return { label: '🔥 ABSOLUTE FRENZY', color: 'text-red-500 bg-red-500/10 border-red-500/25', level: 4 };
    if (bidsCount >= 5) return { label: '⚡ HOT MATCH', color: 'text-amber-400 bg-amber-400/10 border-amber-400/25', level: 3 };
    if (bidsCount >= 2) return { label: '📈 WARMING UP', color: 'text-cyan-400 bg-cyan-400/10 border-cyan-500/15', level: 2 };
    return { label: '🧊 CHILL', color: 'text-muted bg-white/5 border-white/5', level: 1 };
  };

  const getCountdownString = (endsAt: number) => {
    // Ensure reactivity on every tick second update
    const _forceUpdate = tick;
    const remains = endsAt - Date.now();
    if (remains <= 0) return "Auction Ended";
    
    const hours = Math.floor(remains / 3600000);
    const minutes = Math.floor((remains % 3600000) / 60000);
    const seconds = Math.floor((remains % 60000) / 1000);
    
    const hStr = hours.toString().padStart(2, '0');
    const mStr = minutes.toString().padStart(2, '0');
    const sStr = seconds.toString().padStart(2, '0');
    
    return `${hStr}H : ${mStr}M : ${sStr}S`;
  };

  return (
    <div className="pt-32 pb-24 px-4 max-w-7xl mx-auto space-y-10">
      
      {/* Upper Title Arena with Buy Dashboard */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center p-6 md:p-8 rounded-3xl bg-surface border border-white/5 relative overflow-hidden gap-8">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand/5 rounded-full filter blur-[120px] pointer-events-none" />
        
        {/* Left header column */}
        <div className="space-y-4 z-10 flex-grow">
          <div className="flex items-center gap-3">
            <span className="bg-brand/10 text-brand border border-brand/20 text-xs font-black px-3.5 py-1 rounded-full flex items-center gap-1.5 uppercase tracking-widest leading-none">
              <Gavel className="w-3.5 h-3.5 animate-pulse" /> Live Auction Block
            </span>
            <button 
              onClick={() => setSoundEnabled(!soundEnabled)} 
              className={cn("p-2 rounded-full border text-muted hover:text-white transition-all", soundEnabled ? "bg-brand/15 border-brand/20 text-brand" : "bg-white/5 border-white/5")}
              title="Toggle retro-pitch bidding chime sounds"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-brand" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> SECURE TRADES
            </span>
            {currentUser && (
              <button
                onClick={() => {
                  fetchUserBids();
                  setIsBidsHistoryOpen(true);
                  if (typeof playSynthSound === 'function') {
                    try { playSynthSound('coin'); } catch(e) {}
                  }
                }}
                className="bg-brand text-surface hover:bg-white text-black transition-all text-[10px] font-black px-3.5 py-1 rounded-full flex items-center gap-1.5 uppercase tracking-widest cursor-pointer select-none hover:scale-[1.03] active:scale-[0.98]"
              >
                <Gavel className="w-3.5 h-3.5" /> Past Bids ({userBids.length})
              </button>
            )}
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter italic leading-none text-white font-sans">
            KDPZ Auctions
          </h1>
          <p className="text-muted text-sm max-w-xl">
            Live Pokémon bidding card engine featuring instant outbid refunds! Bid using <span className="text-brand font-bold">KDPEZO coins</span>. Win, verify instantly, and increase your inventory value!
          </p>
        </div>

        {/* Dynamic Pocket Wallet & simulated Purchase center */}
        <div className="min-w-[320px] w-full lg:w-auto z-10">
          {currentUser ? (
            <div className="glass-card p-6 border-brand/20 bg-gradient-to-br from-brand/[0.04] to-yellow-500/[0.01] flex flex-col justify-between gap-4 relative overflow-hidden rounded-2xl">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center border border-yellow-500/20 text-yellow-500">
                    <Coins className="w-7 h-7 animate-bounce" />
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">Official Balance</p>
                    <p className="text-3xl font-black text-yellow-400 font-mono tracking-tight glow-sm leading-none mt-1">
                      {userProfile?.kdpezoBalance ?? 2000} <span className="text-xs font-normal">KDPEZO</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Purchase Trigger (Explicit payment prompt requirement) */}
              <button
                onClick={() => {
                  setTopUpStep('select');
                  setIsTopUpOpen(true);
                  playSynthSound('coin');
                }}
                className="w-full relative py-3.5 bg-yellow-400 hover:bg-yellow-500 text-black active:scale-[0.98] rounded-xl cursor-pointer select-none transition-all duration-150 font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 shadow-lg shadow-yellow-500/10"
              >
                <CreditCard className="w-4 h-4 text-black" /> Buy KDPEZO Coins
              </button>

              <button
                onClick={() => {
                  fetchUserBids();
                  setIsBidsHistoryOpen(true);
                  playSynthSound('coin');
                }}
                className="w-full relative py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 active:scale-[0.98] rounded-xl cursor-pointer select-none transition-all duration-150 font-bold uppercase tracking-widest text-[10px] flex items-center justify-center gap-2"
              >
                <Gavel className="w-3.5 h-3.5" /> My Bidding Activity Journal
              </button>
              
              <div className="flex items-center justify-center gap-2 text-[10px] text-muted-foreground font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> GCash, Maya & Bank transfers supported
              </div>
            </div>
          ) : (
            <div className="glass-card p-6 border-edge flex items-center justify-center text-center rounded-2xl bg-white/[0.01] min-h-[140px]">
              <span className="text-xs text-muted uppercase tracking-widest font-bold">Sign in below to start live coin bidding!</span>
            </div>
          )}
        </div>
      </div>

      {/* Rival Contender Arena panel log (making layout super live/active) */}
      {currentUser && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-surface/50 p-5 rounded-2xl border border-white/5">
          <div className="space-y-2 col-span-1 border-r border-white/5 pr-4 flex flex-col justify-center">
            <div className="flex items-center gap-2 text-brand">
              <Zap className="w-5 h-5 animate-pulse text-yellow-400" />
              <h3 className="text-sm font-black uppercase tracking-wider text-white">Rival Contender Bot</h3>
            </div>
            <p className="text-xs text-muted">
              Simulates hostile bids from active KDPZ collection rivals (Ash, Misty, Gary) to let you experience live competition, getting outbid, and instant transaction refunds.
            </p>
            <div className="pt-2 flex items-center gap-2">
              <button
                onClick={() => {
                  setBotChallengersEnabled(!botChallengersEnabled);
                  playSynthSound('coin');
                  addBotLog(botChallengersEnabled ? "Contender simulation suspended" : "Simulation active: Rivals are lurking!");
                }}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[10px] font-mono uppercase font-black transition-all",
                  botChallengersEnabled ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-white/5 text-muted border border-white/5"
                )}
              >
                {botChallengersEnabled ? "● CHALLENGERS ACTIVE" : "○ SUSPENDED"}
              </button>
            </div>
          </div>

          <div className="col-span-2 space-y-1.5 flex flex-col justify-start">
            <span className="text-[10px] uppercase font-bold tracking-widest text-muted block mb-1">Rival Action Broadcast Feed</span>
            <div className="max-h-24 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-white/10 pr-2">
              {botActionLog.length === 0 ? (
                <div className="text-[10px] font-mono text-muted py-4 italic">No rival encounters recorded on this screen yet. Place some bids to trigger active trainers!</div>
              ) : (
                botActionLog.map((log, li) => (
                  <div key={li} className="text-[10px] font-mono text-amber-300/90 flex items-center gap-2 bg-yellow-500/[0.02] p-1 px-2.5 rounded border border-yellow-500/5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                    <span>{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Panel Toggle */}
      {isAdmin && (
        <div className="bg-blue-500/5 border border-blue-500/10 rounded-2xl p-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Award className="text-blue-400 w-6 h-6 animate-pulse" />
              <div>
                <h3 className="text-lg font-bold uppercase italic">Admin Bidding Controller</h3>
                <p className="text-xs text-muted">Spawn active card bidding campaigns across KDPZ Market.</p>
              </div>
            </div>
            <button 
              onClick={() => setIsFormOpen(!isFormOpen)}
              className="btn-primary bg-blue-600 border-blue-500 hover:bg-blue-700 px-4 py-2 text-xs flex items-center gap-2 uppercase tracking-wider font-bold"
            >
              <Plus className="w-4 h-4" /> {isFormOpen ? "Close Spawner" : "Setup New Auction"}
            </button>
          </div>

          <AnimatePresence>
            {isFormOpen && (
              <motion.form 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                onSubmit={handlePostAuction}
                className="mt-6 border-t border-white/5 pt-6 grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                <div className="space-y-4">
                  <div>
                    <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Preset Card Presets (Quick select)</label>
                    <div className="grid grid-cols-2 gap-2">
                      {cardTemplateImages.map((pt) => (
                        <button
                          key={pt.name}
                          type="button"
                          onClick={() => setForm(p => ({ ...p, cardName: pt.name, imageUrl: pt.url }))}
                          className={cn("p-2 rounded-xl text-[10px] text-left border uppercase tracking-wider transition-all", form.cardName === pt.name ? "bg-blue-500/20 border-blue-400 text-white font-bold" : "border-edge text-muted hover:border-white/20")}
                        >
                          {pt.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Custom Card Title</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Shadow Lugia Legendary"
                      className="input-field w-full h-11 text-sm uppercase font-mono tracking-widest text-white placeholder-muted-foreground"
                      value={form.cardName}
                      onChange={e => setForm(p => ({ ...p, cardName: e.target.value }))}
                      required
                    />
                  </div>

                  <div>
                    <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Card Image URL</label>
                    <input 
                      type="text" 
                      placeholder="e.g. https://images.unsplash.com/..."
                      className="input-field w-full h-11 text-xs font-mono text-white placeholder-muted-foreground"
                      value={form.imageUrl}
                      onChange={e => setForm(p => ({ ...p, imageUrl: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Expansion Set</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Obsidian Flames"
                        className="input-field w-full h-11 text-xs font-mono text-white"
                        value={form.set}
                        onChange={e => setForm(p => ({ ...p, set: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Card Rarity</label>
                      <select 
                        value={form.rarity}
                        onChange={e => setForm(p => ({ ...p, rarity: e.target.value }))}
                        className="input-field w-full h-11 text-xs uppercase cursor-pointer text-white bg-black/90"
                      >
                        <option value="Secret Rare">Secret Rare</option>
                        <option value="Ultra Rare">Ultra Rare</option>
                        <option value="Holographic">Holographic</option>
                        <option value="Alternative Art">Alternative Art</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Starting Bid (KDPEZO)</label>
                      <input 
                        type="number" 
                        min="50"
                        className="input-field w-full h-11 text-sm font-mono text-white"
                        value={form.startingBid}
                        onChange={e => setForm(p => ({ ...p, startingBid: Number(e.target.value) }))}
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Duration (Minutes)</label>
                      <input 
                        type="number" 
                        min="1"
                        className="input-field w-full h-11 text-sm font-mono text-white"
                        value={form.durationMinutes}
                        onChange={e => setForm(p => ({ ...p, durationMinutes: Number(e.target.value) }))}
                        required
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    className="btn-primary w-full h-12 bg-blue-600 border-blue-500 hover:bg-blue-700 text-xs font-bold uppercase tracking-widest mt-6"
                  >
                    Broadcast Auction Live
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Main Grid Card View */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-12 h-12 border-2 border-brand border-t-transparent rounded-full"
          />
          <span className="text-xs text-muted uppercase tracking-widest font-bold">Loading card auctions...</span>
        </div>
      ) : auctions.length === 0 ? (
        <div className="text-center py-24 bg-surface rounded-2xl border border-white/5">
          <Dice5 className="w-12 h-12 text-muted mx-auto mb-4 animate-bounce" />
          <h3 className="text-xl font-bold uppercase">No active card bidding epochs yet</h3>
          <p className="text-sm text-muted max-w-sm mx-auto mt-2">
            Ask the administrator to spin up card items on the market or wait for a scheduled match!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {auctions.map((auc) => {
            const endsAt = auc.endsAt;
            const isEnded = Date.now() > endsAt || auc.status === 'ended';
            const highestBidderName = auc.highestBidderName || "No Bids Placed";
            const bids = bidsByAuction[auc.id] || [];
            
            // local state custom bid amount
            const currentMinBid = auc.currentBid ? auc.currentBid + 10 : auc.startingBid;
            const customBidVal = customBids[auc.id] || '';

            // Compute dynamic heat
            const heatInfo = getAuctionHeatLevel(bids.length);

            return (
              <motion.div 
                key={auc.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ 
                  opacity: 1, 
                  y: 0,
                  x: vibratingCard[auc.id] ? [0, -4, 4, -4, 4, 0] : 0
                }}
                transition={{ duration: 0.3 }}
                className={cn(
                  "glass-card p-6 border flex flex-col justify-between relative overflow-hidden transition-all duration-300 rounded-2xl",
                  isEnded 
                    ? "opacity-80 border-white/5 bg-white/[0.01]" 
                    : auc.highestBidderId === currentUser?.uid
                      ? "border-emerald-500/40 bg-emerald-500/[0.01] shadow-emerald-950/20 shadow-xl"
                      : "border-brand/10 hover:border-brand/30 hover:shadow-2xl"
                )}
              >
                {/* Shiny holographic glass style header line */}
                {!isEnded && (
                  <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-cyan-400 via-pink-500 to-yellow-400 animate-pulse z-15" />
                )}



                <div className="flex flex-col sm:flex-row gap-6">
                  {/* Left Column card photo */}
                  <div className="w-full sm:w-2/5 aspect-[3/4] relative rounded-xl overflow-hidden bg-black/40 border border-white/5 flex items-center justify-center group flex-shrink-0">
                    <img 
                      src={auc.imageUrl} 
                      alt={auc.cardName}
                      className="w-full h-full object-cover select-none group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* Rarity & Expansion Set Overlays */}
                    <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full text-[8px] uppercase font-black text-brand tracking-widest border border-brand/20">
                      {auc.rarity || 'Trainer Spot'}
                    </div>

                    {isEnded ? (
                      <div className="absolute inset-0 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4">
                        <Trophy className="w-10 h-10 text-yellow-400 mb-2 animate-bounce" />
                        <span className="text-xs font-black uppercase text-center text-white italic tracking-wider">
                          SOLD OUT
                        </span>
                        <span className="text-[10px] uppercase text-amber-400 text-center font-bold tracking-tight mt-1 truncate max-w-full">
                          {auc.highestBidderName || "None"}
                        </span>
                      </div>
                    ) : (
                      <div className="absolute bottom-3 inset-x-3 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-mono text-cyan-400 border border-cyan-500/20">
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span className="font-bold tracking-wider">{getCountdownString(endsAt)}</span>
                      </div>
                    )}
                  </div>

                  {/* Right Column Card text & specs */}
                  <div className="flex-grow flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <span className="text-[9px] uppercase font-mono tracking-widest text-muted block">
                          {auc.set || 'Legendary Expansion'}
                        </span>
                        {/* Dynamic heat indicator */}
                        <span className={cn("text-[8px] font-mono font-bold tracking-widest px-2 py-0.5 rounded border uppercase", heatInfo.color)}>
                          {heatInfo.label}
                        </span>
                      </div>

                      <h2 className="text-2xl font-black uppercase italic tracking-tighter leading-tight text-white mb-2 truncate">
                        {auc.cardName}
                      </h2>

                      {/* Current Bid info card */}
                      <div className="grid grid-cols-2 gap-4 bg-white/[0.02] border border-white/5 rounded-xl p-3 mb-4">
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-muted font-bold">Highest Outlay</p>
                          <p className="text-xl font-extrabold font-mono text-yellow-400 flex items-center gap-1">
                            <span className="text-yellow-400">{auc.currentBid}</span>
                            <span className="text-[9px] text-yellow-500/80 font-normal">KDPEZO</span>
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] uppercase tracking-wider text-muted font-bold">Active Leader</p>
                          <p className={cn(
                            "text-xs font-black uppercase truncate mt-1 flex items-center gap-1",
                            auc.highestBidderId === currentUser?.uid ? "text-emerald-400" : "text-white"
                          )}>
                            <User className="w-3 h-3 text-muted" /> 
                            {auc.highestBidderId === currentUser?.uid ? "You 👑" : highestBidderName}
                          </p>
                        </div>
                      </div>

                      {/* Dynamic Bidding Arena Status Section */}
                      <div className="mb-4 p-3.5 bg-brand/10 border border-brand/25 rounded-xl relative overflow-hidden flex flex-col gap-2 shadow-inner">
                        <div className="absolute top-0 right-0 w-16 h-16 bg-brand/20 rounded-full filter blur-md pointer-events-none" />
                        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                          <span className="text-muted text-[10px]">Highest Bidder:</span>
                          <span className={cn(
                            "truncate max-w-[160px] flex items-center gap-1 font-extrabold",
                            auc.highestBidderId === currentUser?.uid ? "text-emerald-400 animate-pulse" : "text-white"
                          )}>
                            <Crown className="w-3.5 h-3.5 text-yellow-400" />
                            {auc.highestBidderId === currentUser?.uid ? "You (Leading 👑)" : highestBidderName}
                          </span>
                        </div>
                        <div className="h-px bg-white/5 w-full" />
                        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                          <span className="text-muted text-[10px]">Time Remaining:</span>
                          <span className={cn(
                            "font-mono font-black flex items-center gap-1.5",
                            isEnded ? "text-red-400 font-bold" : "text-yellow-400 animate-pulse"
                          )}>
                            <Clock className={cn("w-3.5 h-3.5 text-yellow-400", !isEnded && "animate-spin")} />
                            {getCountdownString(endsAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Input interaction zone */}
                    {!isEnded ? (
                      isAdmin ? (
                        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5 text-center mt-3 flex flex-col gap-3">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-widest text-red-500 block mb-1 font-black">
                              🛡️ ADMIN CONTROL
                            </span>
                            <span className="text-xs text-muted-foreground block font-sans">
                              Bidding & purchasing are disabled for admins.
                            </span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteAuction(auc.id);
                            }}
                            className="w-full h-11 justify-center rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 bg-red-950/40 hover:bg-red-900 border border-red-500/35 hover:border-red-500 hover:text-white text-red-200 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-lg"
                          >
                            <Trash2 className="w-4 h-4 text-red-400" />
                            Delete Auction Listing
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                        {/* Interactive Quick Add Bid multipliers with custom feedback labels */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleBid(auc.id, auc.currentBid + 25)}
                            className="flex-grow bg-white/5 hover:bg-white/10 active:scale-95 py-2 rounded-lg text-[9px] font-bold tracking-widest border border-white/5 text-white transition-all flex flex-col items-center justify-center"
                            title="Poke Bid"
                          >
                            <span>+25 🪙</span>
                            <span className="text-[8px] text-muted-foreground font-normal lowercase font-sans">minor squeeze</span>
                          </button>
                          <button
                            onClick={() => handleBid(auc.id, auc.currentBid + 100)}
                            className="flex-grow bg-brand/5 hover:bg-brand/15 active:scale-95 py-2 rounded-lg text-[9px] font-bold tracking-widest border border-brand/20 text-brand transition-all flex flex-col items-center justify-center animate-pulse"
                            title="Trainer Strike"
                          >
                            <span>+100 🪙</span>
                            <span className="text-[8px] text-brand/80 font-normal lowercase font-sans">power hit</span>
                          </button>
                          <button
                            onClick={() => handleBid(auc.id, auc.currentBid + 500)}
                            className="flex-grow bg-yellow-500/5 hover:bg-yellow-500/15 active:scale-95 py-2 rounded-lg text-[9px] font-bold tracking-widest border border-yellow-500/20 text-yellow-400 transition-all flex flex-col items-center justify-center"
                            title="Whale Smash"
                          >
                            <span>+500 🪙</span>
                            <span className="text-[8px] text-yellow-500/80 font-normal lowercase font-sans">collector crash</span>
                          </button>
                        </div>

                        {/* Custom amount line */}
                        <div className="flex gap-2">
                          <input 
                            type="number" 
                            placeholder={`Min ${currentMinBid}`}
                            value={customBidVal}
                            onChange={e => setCustomBids(prev => ({ ...prev, [auc.id]: e.target.value }))}
                            className="input-field flex-grow h-10 text-xs font-mono text-white placeholder-muted-foreground"
                          />
                          <button 
                            onClick={() => {
                              const amount = Number(customBidVal);
                              if (!amount || isNaN(amount)) {
                                setBiddingErrors(p => ({ ...p, [auc.id]: "Invalid number!" }));
                                return;
                              }
                              handleBid(auc.id, amount);
                            }}
                            className="btn-primary h-10 px-6 text-xs font-black uppercase tracking-widest"
                          >
                            BID
                          </button>
                        </div>

                        {/* Notice messages / errors */}
                        {biddingErrors[auc.id] && (
                          <div className="flex items-center gap-1.5 text-[10px] text-red-400 font-bold uppercase tracking-wider bg-red-400/5 p-2 rounded-lg border border-red-500/15">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {biddingErrors[auc.id]}
                          </div>
                        )}

                        {auc.highestBidderId === currentUser?.uid && (
                          <div className="flex items-center justify-center gap-1.5 text-[10px] text-emerald-400 font-bold uppercase tracking-wider bg-emerald-500/5 p-2 rounded-lg border border-emerald-500/15">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400 animate-spin" /> You are the Leading Bidder! Protect this price block.
                          </div>
                        )}
                        
                        {auc.highestBidderId && auc.highestBidderId !== currentUser?.uid && (
                          <div className="flex items-center justify-center gap-1.5 text-[10px] text-yellow-400 font-bold uppercase tracking-wider bg-yellow-500/5 p-2 rounded-lg border border-yellow-500/15">
                            <Flame className="w-3.5 h-3.5 text-yellow-500 animate-pulse" /> Someone surpassed your bid! Coins refunded instantly.
                          </div>
                        )}
                      </div>
                    )) : (
                      // Bidding epoch is complete
                      <div>
                        {isAdmin ? (
                          <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5 text-center flex flex-col gap-3">
                            <div>
                              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 block mb-1 font-black">
                                🛡️ ARCHIVED LISTING
                              </span>
                              <span className="text-xs text-muted-foreground block font-sans">
                                Bidding closed. Winner: {highestBidderName}
                              </span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteAuction(auc.id);
                              }}
                              className="w-full h-11 justify-center rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 bg-red-950/40 hover:bg-red-900 border border-red-500/35 hover:border-red-500 hover:text-white text-red-200 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer shadow-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                              Delete Archived Listing
                            </button>
                          </div>
                        ) : auc.highestBidderId === currentUser?.uid ? (
                          auc.claimedBy ? (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-center flex items-center justify-center gap-2">
                              <Trophy className="w-4 h-4 text-emerald-400 animate-bounce" />
                              <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">You claimed this card! Sent to inventory</span>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleClaim(auc)}
                              disabled={claiming === auc.id}
                              className="btn-primary w-full h-11 bg-emerald-600 border-emerald-500 hover:bg-emerald-700 text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2"
                            >
                              {claiming === auc.id ? (
                                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                              ) : (
                                <>
                                  <Crown className="w-4 h-4 text-yellow-300 animate-spin" /> CLAIM CHAMPION CARD
                                </>
                              )}
                            </button>
                          )
                        ) : (
                          <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3 text-center">
                            <span className="text-xs text-muted font-bold uppercase tracking-widest flex items-center justify-center gap-1">
                              Bidding Closed (Winner: {highestBidderName})
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Bid Feed Logs (collapsible/scrollable) */}
                {bids.length > 0 && (
                  <div className="mt-5 border-t border-white/[0.03] pt-4">
                    <p className="text-[9px] uppercase font-bold tracking-widest text-muted mb-2 flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5 text-yellow-400" /> Bidding Activity Logs ({bids.length} total)
                    </p>
                    <div className="max-h-24 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-white/15 pr-2">
                      {bids.map((bid, bi) => (
                        <div key={bid.id || bi} className="flex justify-between items-center text-[10px] font-mono p-1 bg-white/[0.01] hover:bg-white/[0.03] rounded px-2 border border-white/5">
                          <span className="text-white/75 flex items-center gap-1 font-sans">
                            {bi === 0 ? <Crown className="w-3 h-3 text-yellow-400 animate-spin" /> : <div className="w-1 h-1 bg-muted rounded-full" />}
                            <span>{bid.userName}</span>
                          </span>
                          <span className="text-yellow-400 font-bold">
                            {bid.amount} KDPEZO
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Simulated Premium Top-Up Modal (E-wallet / Bank Platform) */}
      <AnimatePresence>
        {isTopUpOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-white/10 w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl relative"
            >
              <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-yellow-400 to-amber-500" />
              
              {/* Header */}
              <div className="p-6 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Coins className="text-yellow-400 w-6 h-6 animate-pulse" />
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-white leading-none">Purchase KDPEZO Coins</h3>
                    <p className="text-[10px] text-muted uppercase tracking-widest mt-1 font-mono">Secure Simulated Checkout Gateway</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsTopUpOpen(false)}
                  className="p-1 px-3 text-muted hover:text-white bg-white/5 rounded-full text-xs font-mono"
                >
                  ESC
                </button>
              </div>

              {/* Dynamic steps content */}
              <div className="p-6 space-y-6">

                {topUpStep === 'select' && (
                  <div className="space-y-4">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-muted block mb-1">Step 1: Choose Your Coin Package</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {COIN_PACKAGES.map((pkg) => {
                        const isChosen = selectedPack?.id === pkg.id;
                        return (
                          <div 
                            key={pkg.id}
                            onClick={() => setSelectedPack(pkg)}
                            className={cn(
                              "relative p-4 rounded-xl cursor-pointer select-none border transition-all flex flex-col justify-between min-h-[110px]",
                              isChosen 
                                ? "bg-yellow-400/10 border-yellow-400 shadow-md shadow-yellow-500/5 text-white" 
                                : "bg-white/[0.01] border-white/5 text-muted hover:border-white/15 hover:text-white"
                            )}
                          >
                            {pkg.badge && (
                              <span className="absolute top-2.5 right-2.5 bg-yellow-400 text-black font-black text-[8px] uppercase px-2 py-0.5 rounded">
                                {pkg.badge}
                              </span>
                            )}
                            
                            <div className="space-y-1 pr-14">
                              <h4 className="text-xs uppercase font-extrabold tracking-wide leading-tight">{pkg.name}</h4>
                              <p className="text-[10px] font-mono text-yellow-400 font-bold">{pkg.bonus}</p>
                            </div>

                            <div className="flex justify-between items-baseline mt-4 border-t border-white/5 pt-2">
                              <span className="text-xl font-black font-mono text-white">{pkg.amount} 🪙</span>
                              <span className="text-xs font-semibold text-muted font-sans">${pkg.price} USD</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => setTopUpStep('payment')}
                      className="w-full h-12 btn-primary uppercase font-bold text-xs tracking-widest mt-4 flex items-center justify-center gap-2"
                    >
                      Process Payment Options <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {topUpStep === 'payment' && selectedPack && (
                  <div className="space-y-5">
                    <div className="flex justify-between items-center bg-white/[0.02] p-3 rounded-xl border border-white/5">
                      <div>
                        <span className="text-[9px] uppercase tracking-wider text-muted font-mono">Summary Packet Chosen</span>
                        <p className="text-sm font-bold text-white uppercase">{selectedPack.name}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] uppercase tracking-wider text-muted font-mono">Simulated Charge</span>
                        <p className="text-sm font-black text-yellow-400 font-mono">${selectedPack.price} USD</p>
                      </div>
                    </div>

                    <span className="text-[10px] uppercase font-bold tracking-widest text-muted block mb-1">Step 2: Choose Payment Method Target</span>
                    
                    {/* Method Tabs */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => { setPaymentMethod('ewallet'); setSubMethod('GCash'); }}
                        className={cn(
                          "py-3 rounded-xl border font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 transition-all",
                          paymentMethod === 'ewallet' ? "bg-brand/10 border-brand text-brand" : "border-white/5 bg-white/[0.01] text-muted"
                        )}
                      >
                        <Smartphone className="w-4 h-4" /> Mobile E-Wallet
                      </button>
                      <button
                        type="button"
                        onClick={() => { setPaymentMethod('bank'); setSubMethod('BDO Bank Transfer'); }}
                        className={cn(
                          "py-3 rounded-xl border font-black uppercase text-xs tracking-wider flex items-center justify-center gap-2 transition-all",
                          paymentMethod === 'bank' ? "bg-amber-400/10 border-amber-400 text-amber-400" : "border-white/5 bg-white/[0.01] text-muted"
                        )}
                      >
                        <CreditCard className="w-4 h-4" /> Bank Account
                      </button>
                    </div>

                    {/* Sub choices & input details */}
                    <div className="space-y-4 bg-black/40 p-4 rounded-2xl border border-white/5">
                      {paymentMethod === 'ewallet' ? (
                        <div className="space-y-3">
                          <label className="text-[9px] uppercase tracking-widest text-muted font-mono block">E-Wallet Service Provider</label>
                          <div className="grid grid-cols-3 gap-2">
                            {['GCash', 'PayMaya', 'PayPal'].map((wallet) => (
                              <button
                                key={wallet}
                                type="button"
                                onClick={() => setSubMethod(wallet)}
                                className={cn(
                                  "py-2 rounded-lg text-xs font-bold transition-all border",
                                  subMethod === wallet ? "bg-white/10 text-white border-white/20" : "border-white/5 text-muted hover:border-white/10"
                                )}
                              >
                                {wallet}
                              </button>
                            ))}
                          </div>

                          <div className="pt-2">
                            <label className="text-[9px] uppercase tracking-widest text-muted font-mono block mb-1.5 font-bold">Simulated Mobile Number</label>
                            <input 
                              type="text" 
                              placeholder="e.g. 0917 123 4567"
                              value={accountNumber}
                              onChange={e => setAccountNumber(e.target.value)}
                              className="input-field w-full h-11 text-sm font-mono text-white"
                              required
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <label className="text-[9px] uppercase tracking-widest text-muted font-mono block">Direct Bank Identifier</label>
                          <div className="grid grid-cols-3 gap-2">
                            {['BDO Unibank', 'BPI Account', 'Metrobank'].map((bk) => (
                              <button
                                key={bk}
                                type="button"
                                onClick={() => setSubMethod(bk)}
                                className={cn(
                                  "py-2 rounded-lg text-[10px] font-bold tracking-tight transition-all border",
                                  subMethod === bk ? "bg-white/10 text-white border-white/20" : "border-white/5 text-muted hover:border-white/10"
                                )}
                              >
                                {bk}
                              </button>
                            ))}
                          </div>

                          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="text-[9px] uppercase tracking-widest text-muted font-mono block mb-1.5 font-bold">Account Pin / Number</label>
                              <input 
                                type="text" 
                                placeholder="e.g. 104-5542-332"
                                value={accountNumber}
                                onChange={e => setAccountNumber(e.target.value)}
                                className="input-field w-full h-11 text-sm font-mono text-white"
                                required
                              />
                            </div>
                            <div>
                              <label className="text-[9px] uppercase tracking-widest text-muted font-mono block mb-1.5 font-bold">Account Holder Name</label>
                              <input 
                                type="text" 
                                placeholder="e.g. Trainer Ash"
                                value={accountName}
                                onChange={e => setAccountName(e.target.value)}
                                className="input-field w-full h-11 text-sm font-sans text-white"
                                required
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={() => setTopUpStep('select')}
                        className="w-1/3 bg-white/5 border border-white/10 text-white rounded-xl h-12 uppercase text-xs font-bold tracking-widest"
                      >
                        Back
                      </button>
                      <button
                        onClick={triggerTopUpCheckout}
                        disabled={!accountNumber}
                        className="flex-grow bg-emerald-600 disabled:opacity-50 hover:bg-emerald-500 text-white font-black uppercase text-xs tracking-widest rounded-xl h-12 flex items-center justify-center gap-2"
                      >
                        Confirm Simulated Payment 💳
                      </button>
                    </div>
                  </div>
                )}

                {topUpStep === 'processing' && (
                  <div className="py-12 flex flex-col items-center justify-center space-y-6 text-center">
                    <div className="relative">
                      <div className="absolute inset-0 bg-yellow-500/20 rounded-full filter blur-xl animate-pulse" />
                      <Loader2 className="w-12 h-12 text-yellow-400 animate-spin relative" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-white">Contacting secure transactional gateway...</h4>
                      <p className="text-xs text-muted-foreground max-w-xs font-mono">
                        Authorizing e-wallet protocol handshakes for mintion of {selectedPack?.amount} KDPEZO. Please wait...
                      </p>
                    </div>
                  </div>
                )}

                {topUpStep === 'success' && (
                  <div className="py-8 text-center space-y-6 select-none">
                    <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-lg">
                      <Check className="w-8 h-8 font-black" />
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xl font-black uppercase italic tracking-tighter text-white">Payment Authorized!</h4>
                      <p className="text-xs text-muted-foreground font-mono">
                        Simulated {subMethod} transaction cleared successfully.
                      </p>
                    </div>

                    <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 max-w-sm mx-auto">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground block">Coins Credited</span>
                      <p className="text-3xl font-black text-yellow-400 font-mono mt-1">+{creditsAdded} KDPEZO</p>
                    </div>

                    <button
                      onClick={() => setIsTopUpOpen(false)}
                      className="btn-primary px-8 h-12 mx-auto uppercase text-xs font-bold tracking-widest flex items-center gap-2 justify-center"
                    >
                      Back to Live Arena <Check className="w-4 h-4" />
                    </button>
                  </div>
                )}

              </div>

              {/* Secure badge footer */}
              <div className="bg-black/30 p-4 border-t border-white/5 flex items-center justify-center gap-2 text-[10px] text-muted-foreground">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Simulated Secure Checkout. No actual money is processed.</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Past Bids History Modal */}
      <AnimatePresence>
        {isBidsHistoryOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-white/10 w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl relative"
            >
              <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-brand to-yellow-400" />
              
              {/* Header */}
              <div className="p-6 border-b border-white/5 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-brand/10 border border-brand/20 text-brand rounded-xl">
                    <Gavel className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase tracking-tight text-white leading-none">Your Bidding Activity Journal</h3>
                    <p className="text-[10px] text-muted uppercase tracking-widest mt-1 font-mono">Live Bids, Leads & Historical Performance</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsBidsHistoryOpen(false)}
                  className="p-1 px-3 text-muted hover:text-white bg-white/5 rounded-full text-xs font-mono"
                >
                  ESC
                </button>
              </div>

              {/* Stats Analytics Dashboard */}
              <div className="p-6 bg-black/35 border-b border-white/5 grid grid-cols-3 gap-4">
                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 text-center">
                  <p className="text-[9px] uppercase tracking-wider text-muted font-mono">Total Bids Placed</p>
                  <p className="text-xl font-mono font-black text-white mt-1">{userBids.length}</p>
                </div>
                <div className="bg-emerald-500/[0.02] border border-emerald-500/10 rounded-xl p-3 text-center">
                  <p className="text-[9px] uppercase tracking-wider text-emerald-400 font-mono">Unique Leads</p>
                  <p className="text-xl font-mono font-black text-emerald-400 mt-1">
                    {new Set(userBids.filter(b => {
                      const a = auctions.find(auc => auc.id === b.auctionId);
                      return a && a.status === 'active' && Date.now() < a.endsAt && a.highestBidderId === currentUser?.uid;
                    }).map(b => b.auctionId)).size}
                  </p>
                </div>
                <div className="bg-yellow-400/[0.02] border border-yellow-400/10 rounded-xl p-3 text-center">
                  <p className="text-[9px] uppercase tracking-wider text-yellow-400 font-mono">Auctions Won</p>
                  <p className="text-xl font-mono font-black text-yellow-400 mt-1">
                    {new Set(userBids.filter(b => {
                      const a = auctions.find(auc => auc.id === b.auctionId);
                      return a && (a.status === 'ended' || Date.now() > a.endsAt) && a.highestBidderId === currentUser?.uid;
                    }).map(b => b.auctionId)).size}
                  </p>
                </div>
              </div>

              <div className="p-6 max-h-[380px] overflow-y-auto space-y-4 scrollbar-thin scrollbar-thumb-white/10 pr-2">
                {loadingUserBids ? (
                  <div className="py-12 flex flex-col items-center justify-center space-y-2">
                    <Loader2 className="w-8 h-8 text-brand animate-spin" />
                    <p className="text-xs text-muted uppercase tracking-widest font-mono">Retrieving your bidding records...</p>
                  </div>
                ) : userBids.length === 0 ? (
                  <div className="py-16 text-center space-y-3 opacity-60">
                    <Gavel className="w-12 h-12 text-muted mx-auto" />
                    <p className="text-xs text-muted uppercase tracking-widest leading-relaxed">
                      Your bidding account ledger is empty. <br />
                      Start biddings on live Pokémons to track.
                    </p>
                  </div>
                ) : (
                  userBids.map((bid, bi) => {
                    const auction = auctions.find(a => a.id === bid.auctionId);
                    
                    // compute state and badges
                    let statusLabel = "";
                    let statusColorClasses = "";
                    
                    if (!auction) {
                      statusLabel = "Not Found";
                      statusColorClasses = "bg-white/5 border-white/10 text-muted";
                    } else {
                      const isAuctionClosed = auction.status === 'ended' || Date.now() > auction.endsAt;
                      const isTopBidder = auction.highestBidderId === currentUser?.uid;
                      const isExactWinningAmount = auction.currentBid === bid.amount;
                      
                      if (isTopBidder) {
                        if (isExactWinningAmount) {
                          if (isAuctionClosed) {
                            statusLabel = "Successful Win 🏆";
                            statusColorClasses = "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 font-extrabold";
                          } else {
                            statusLabel = "Leading Bid (Winning) 👑";
                            statusColorClasses = "bg-brand/15 border-brand/25 text-brand animate-pulse font-extrabold";
                          }
                        } else {
                          // This user updated their bid, but this particular log was an earlier lower bid
                          statusLabel = "Superseded (Unsuccessful) 📈";
                          statusColorClasses = "bg-white/5 border-white/5 text-muted-foreground";
                        }
                      } else {
                        statusLabel = "Unsuccessful (Outbid) 🪙";
                        statusColorClasses = "bg-red-500/10 border-red-500/20 text-red-400 font-extrabold";
                      }
                    }

                    return (
                      <div 
                        key={bid.id || bi} 
                        className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 transition-all text-sm group"
                      >
                        <div className="flex items-center gap-3">
                          {auction?.imageUrl && (
                            <img src={auction.imageUrl} className="w-11 h-14 object-cover rounded-lg border border-white/5 pointer-events-none group-hover:scale-105 transition-all" />
                          )}
                          <div>
                            <p className="font-extrabold uppercase tracking-tight text-white group-hover:text-brand transition-all">
                              {auction ? auction.cardName : 'Archived Auction'}
                            </p>
                            <p className="text-[10px] text-muted uppercase tracking-wider font-mono mt-0.5">
                              {auction ? `${auction.rarity || 'Secret Rare'} • ${auction.set || 'Main collection'}` : 'N/A'}
                            </p>
                            <span className="text-[9px] text-muted-foreground font-mono block mt-1">
                              Placed: {new Date(bid.createdAt).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <div className="text-right flex flex-col items-end gap-1.5 justify-center">
                          <span className="text-sm font-black font-mono text-yellow-400 text-right">
                            {bid.amount} KDPEZO
                          </span>
                          <span className={cn("text-[9px] uppercase tracking-wider font-extrabold border px-2 py-0.5 rounded-full text-right", statusColorClasses)}>
                            {statusLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="bg-black/30 p-4 border-t border-white/5 flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                <span>Synchronized with secure digital block ledger</span>
                <button
                  type="button"
                  onClick={fetchUserBids}
                  className="hover:text-white bg-white/5 border border-white/10 hover:bg-white/10 text-white select-none px-2 py-0.5 rounded font-bold uppercase transition-all duration-100"
                >
                  Force Reload
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
