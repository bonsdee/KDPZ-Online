import { useState, useEffect, useMemo, ReactNode } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { 
  X, 
  Search, 
  ShoppingBag, 
  Heart, 
  History,
  CheckCircle2,
  TrendingUp,
  Package,
  Plus,
  ShieldCheck,
  Newspaper
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { initFirebase, getAuthInstance, isFirebaseReady } from './lib/firebase';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { HighlightFeed } from './components/HighlightFeed';
import { AuthModal } from './components/AuthModal';
import { ManageAdminsModal } from './components/ManageAdminsModal';
import { AddProductModal } from './components/AddProductModal';
import { ToastContainer, toast } from './components/ToastContainer';
import { AddNewsModal } from './components/AddNewsModal';
import firebaseConfig from '../firebase-applet-config.json';
import NewsPage from './pages/NewsPage';
import AuctionsPage from './pages/AuctionsPage';
import BinderPage from './pages/BinderPage';
import WheelOfFortunePage from './pages/WheelOfFortunePage';
import { Product, Order, Highlight, UserProfile, NewsItem } from './types';
import { INITIAL_PRODUCTS } from './constants';
import { productService, wishlistService, orderService, highlightService, userService, newsService } from './services/storeService';
import { formatCurrency, cn } from './lib/utils';

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cart, setCart] = useState<{product: Product, quantity: number}[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSet, setSelectedSet] = useState<string>('All');
  const [selectedRarity, setSelectedRarity] = useState<string>('All');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOrdersOpen, setIsOrdersOpen] = useState(false);
  const [isHighlightModalOpen, setIsHighlightModalOpen] = useState(false);
  const [isManageAdminsOpen, setIsManageAdminsOpen] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [isAddNewsOpen, setIsAddNewsOpen] = useState(false);
  const [orderHistory, setOrderHistory] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Dynamic Theme state with persistent storage
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const stored = localStorage.getItem('theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch (e) {}
    return 'dark'; // default theme is premium dark mode
  });

  useEffect(() => {
    try {
      const root = window.document.documentElement;
      if (theme === 'light') {
        root.classList.add('light');
        root.classList.remove('dark');
      } else {
        root.classList.add('dark');
        root.classList.remove('light');
      }
      localStorage.setItem('theme', theme);
    } catch (e) {
      console.warn('Fail to sync document class theme token:', e);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Form State for Admin Post
  const [highlightForm, setHighlightForm] = useState({
    userName: '',
    cardName: '',
    type: 'pull' as 'pull' | 'purchase'
  });

  // Initialize Firebase and Session
  useEffect(() => {
    const startup = async () => {
      await initFirebase();
      const auth = getAuthInstance();
      
      if (!isFirebaseReady()) {
        setProducts(INITIAL_PRODUCTS);
        setLoading(false);
        return;
      }

      onAuthStateChanged(auth!, async (user) => {
        setCurrentUser(user);
        if (user) {
          await userService.syncProfile(user);
          const profile = await userService.getProfile(user.uid);
          setUserProfile(profile as UserProfile);
          wishlistService.get(user.uid).then(setWishlistIds);
          orderService.getHistory(user.uid).then(setOrderHistory);
        } else {
          setUserProfile(null);
          setWishlistIds([]);
          setOrderHistory([]);
        }
      });

      productService.getAll().then(dbProducts => {
        if (dbProducts && dbProducts.length > 0) {
          setProducts(dbProducts as Product[]);
        } else {
          setProducts(INITIAL_PRODUCTS);
        }
      });

      highlightService.getAll().then(dbHighlights => {
        if (dbHighlights) setHighlights(dbHighlights as Highlight[]);
      });

      newsService.getAll().then(dbNews => {
        if (dbNews) setNews(dbNews as NewsItem[]);
        setLoading(false);
      });
    };

    startup();
  }, []);

  const login = async () => {
    if (isLoggingIn) return;
    const auth = getAuthInstance();
    if (!auth) {
      alert("Firebase integration is not fully configured (missing local config file). Try using the 'Enter as Demo Guest' option!");
      return;
    }
    setIsLoggingIn(true);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
      setIsAuthModalOpen(false);
    } catch (e: any) {
      console.warn("Firebase Auth popup error encountered:", e);
      // Suppress standard popup cancel / closure errors
      if (
        e.code === 'auth/cancelled-popup-request' ||
        e.code === 'auth/popup-closed-by-user' ||
        e.message?.includes('cancelled-popup-request') ||
        e.message?.includes('popup-closed-by-user')
      ) {
        // Safe to ignore as they indicate user or system level cancellations
      } else if (e.code === 'auth/popup-blocked') {
        alert("Sign-in popup was blocked by your browser. Please configure your browser to allow popups for this site and try again, or use the Demo Bypass.");
      } else {
        alert(`Authentication unsuccessful: ${e.message || String(e)}`);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const loginDemo = async () => {
    const DEMO_USER = {
      uid: 'demo-trainer',
      email: 'demo-trainer@poke-collector.com',
      displayName: 'Champion Trainer',
      photoURL: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=100',
      emailVerified: true
    } as any;
    setCurrentUser(DEMO_USER);
    const profile = await userService.getProfile('demo-trainer');
    setUserProfile(profile as UserProfile);
  };

  const logout = async () => {
    if (currentUser?.uid === 'demo-trainer') {
      setCurrentUser(null);
      setUserProfile(null);
      return;
    }
    const auth = getAuthInstance();
    if (!auth) {
      setCurrentUser(null);
      setUserProfile(null);
      return;
    }
    await signOut(auth);
    setCurrentUser(null);
    setUserProfile(null);
  };

  const refreshProfile = async () => {
    if (currentUser) {
      const profile = await userService.getProfile(currentUser.uid);
      setUserProfile(profile as UserProfile);
    }
  };

  // Admin Highlight Post
  const postHighlight = async () => {
    if (!highlightForm.userName || !highlightForm.cardName) return;
    const id = await highlightService.create(highlightForm);
    if (id) {
      alert("Post successful!");
      setIsHighlightModalOpen(false);
      highlightService.getAll().then(h => h && setHighlights(h as Highlight[]));
      setHighlightForm({ userName: '', cardName: '', type: 'pull' });
    }
  };

  // Filter Logic
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSet = selectedSet === 'All' || p.set === selectedSet;
      const matchesRarity = selectedRarity === 'All' || p.rarity === selectedRarity;
      return matchesSearch && matchesSet && matchesRarity;
    });
  }, [products, searchQuery, selectedSet, selectedRarity]);

  const sets = useMemo(() => ['All', ...new Set(products.map(p => p.set))], [products]);
  const rarities = useMemo(() => ['All', ...new Set(products.map(p => p.rarity))], [products]);

  // Cart Functions
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const toggleWishlist = async (productId: string) => {
    if (!currentUser) {
      alert("Please sign in to save wishlists.");
      return;
    }
    await wishlistService.toggle(currentUser.uid, productId);
    setWishlistIds(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const checkout = async () => {
    if (!currentUser) {
      alert("Please sign in to checkout.");
      return;
    }
    if (userProfile?.role === 'admin') {
      alert("Admins are restricted from making purchases.");
      return;
    }
    const total = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
    const orderItems = cart.map(item => ({
      productId: item.product.id,
      quantity: item.quantity,
      priceAtTime: item.product.price,
      name: item.product.name
    }));

    const orderId = await orderService.create(currentUser.uid, orderItems, total);
    if (orderId) {
      setCart([]);
      setIsCartOpen(false);
      alert("Order placed successfully!");
      // Refresh local stock and history
      orderService.getHistory(currentUser.uid).then(setOrderHistory);
      productService.getAll().then(p => p && setProducts(p as Product[]));
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const isConfirmed = await toast.confirm("Are you sure you want to permanently delete this product listing?", {
      type: 'danger',
      title: 'Delete Product Confirmation',
      confirmText: 'Confirm Deletion',
      cancelText: 'Retain Product'
    });
    if (!isConfirmed) return;
    try {
      await productService.delete(productId);
      const p = await productService.getAll();
      if (p) setProducts(p as Product[]);
      toast.success("Product listing removed successfully.");
    } catch (e: any) {
      toast.error("Failed to delete listing: " + e.message);
    }
  };

  const handleDeleteNews = async (newsId: string) => {
    const isConfirmed = await toast.confirm("Are you sure you want to permanently delete this news bulletin?", {
      type: 'danger',
      title: 'Delete News Confirmation',
      confirmText: 'Confirm Deletion',
      cancelText: 'Retain Bulletin'
    });
    if (!isConfirmed) return;
    try {
      await newsService.delete(newsId);
      const n = await newsService.getAll();
      if (n) setNews(n as NewsItem[]);
      toast.success("News bulletin deleted successfully.");
    } catch (e: any) {
      toast.error("Failed to delete news item: " + e.message);
    }
  };

  const isAdmin = userProfile?.role === 'admin';

  if (loading) return (
    <div className="min-h-screen bg-surface flex items-center justify-center">
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="w-8 h-8 border-2 border-brand border-t-transparent rounded-full"
      />
    </div>
  );

  return (
    <Router>
      <div className="min-h-screen">
        <Navbar 
          cartCount={cart.reduce((acc, i) => acc + i.quantity, 0)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenWishlist={() => setIsWishlistOpen(true)}
          onOpenUser={currentUser ? logout : () => setIsAuthModalOpen(true)}
          user={currentUser}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <ToastContainer />

        <AuthModal 
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onLoginGoogle={login}
          onLoginDemo={loginDemo}
          isLoggingIn={isLoggingIn}
          projectId={firebaseConfig?.projectId || ''}
        />

        <Routes>
          <Route path="/" element={
            <main className="pt-32 pb-20 max-w-7xl mx-auto px-6">
              {/* Header & Search */}
              <section className="mb-12">
                <motion.h1 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-5xl sm:text-7xl md:text-8xl font-black uppercase tracking-tighter mb-8 italic"
                >
                  Catch 'Em <br/> All Here.
                </motion.h1>

                <HighlightFeed highlights={highlights} />

                <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-end mt-12">
                  <div className="relative flex-grow w-full md:w-auto">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
                    <input 
                      type="text" 
                      placeholder="SEARCH FOR CARDS, PACKS, OR BOXES..."
                      className="input-field w-full pl-12 h-14 text-sm tracking-widest uppercase font-medium"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="flex gap-4 w-full md:w-auto">
                    <div className="flex flex-col gap-1 flex-grow md:flex-initial">
                      <label className="text-[10px] uppercase tracking-widest text-muted ml-3">Set</label>
                      <select 
                        value={selectedSet}
                        onChange={(e) => setSelectedSet(e.target.value)}
                        className="input-field h-14 min-w-[140px] appearance-none"
                      >
                        {sets.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1 flex-grow md:flex-initial">
                      <label className="text-[10px] uppercase tracking-widest text-muted ml-3">Rarity</label>
                      <select 
                        value={selectedRarity}
                        onChange={(e) => setSelectedRarity(e.target.value)}
                        className="input-field h-14 min-w-[140px] appearance-none"
                      >
                        {rarities.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </section>

              {/* Product Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                <AnimatePresence mode="popLayout">
                  {filteredProducts.map((product) => (
                    <ProductCard 
                      key={product.id || product.name}
                      product={product}
                      onAddToCart={addToCart}
                      onToggleWishlist={toggleWishlist}
                      isWishlisted={wishlistIds.includes(product.id)}
                      isAdmin={isAdmin}
                      onDelete={handleDeleteProduct}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {filteredProducts.length === 0 && (
                <div className="text-center py-20">
                  <p className="text-muted uppercase tracking-widest">No products found for this criteria.</p>
                </div>
              )}
            </main>
          } />
          <Route path="/news" element={<NewsPage products={products} highlights={highlights} news={news} isAdmin={isAdmin} onDeleteNews={handleDeleteNews} />} />
          <Route path="/auctions" element={<AuctionsPage currentUser={currentUser} userProfile={userProfile} onRefreshProfile={refreshProfile} />} />
          <Route path="/binder" element={<BinderPage currentUser={currentUser} userProfile={userProfile} onRefreshProfile={refreshProfile} />} />
          <Route path="/wheel" element={<WheelOfFortunePage currentUser={currentUser} userProfile={userProfile} onRefreshProfile={refreshProfile} />} />
        </Routes>

        {/* Floating Cart Drawer */}
        <Drawer 
          isOpen={isCartOpen} 
          onClose={() => setIsCartOpen(false)}
          title="Your Collection"
          icon={<ShoppingBag className="w-6 h-6" />}
        >
          <div className="flex flex-col h-full">
            <div className="flex-grow overflow-y-auto pr-2 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-30">
                  <ShoppingBag className="w-12 h-12 mb-4" />
                  <p className="uppercase tracking-widest text-sm">Cart is empty</p>
                </div>
              ) : (
                cart.map(item => (
                  <div key={item.product.id} className="flex gap-4 p-3 bg-white/5 rounded-xl border border-white/5">
                    <img src={item.product.imageUrl} className="w-16 h-16 object-cover rounded-lg" />
                    <div className="flex-grow">
                      <h4 className="text-sm font-bold uppercase">{item.product.name}</h4>
                      <p className="text-xs text-muted mb-2 font-mono">{formatCurrency(item.product.price)} x {item.quantity}</p>
                      <button 
                        onClick={() => setCart(prev => prev.filter(i => i.product.id !== item.product.id))}
                        className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            {cart.length > 0 && (
              <div className="pt-6 border-t border-white/10 mt-6">
                <div className="flex justify-between mb-4">
                  <span className="uppercase text-xs tracking-widest text-muted">Total Amount</span>
                  <span className="text-xl font-mono">
                    {formatCurrency(cart.reduce((acc, i) => acc + i.product.price * i.quantity, 0))}
                  </span>
                </div>
                <button 
                  onClick={checkout} 
                  disabled={isAdmin}
                  className={cn(
                    "w-full h-14 flex items-center justify-center gap-2",
                    isAdmin ? "bg-white/5 border border-white/10 text-muted pointer-events-none" : "btn-primary"
                  )}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{isAdmin ? "ADMIN CONTROL RESTRICTED" : "CHECKOUT NOW"}</span>
                </button>
              </div>
            )}
          </div>
        </Drawer>

        {/* Wishlist Drawer */}
        <Drawer 
          isOpen={isWishlistOpen} 
          onClose={() => setIsWishlistOpen(false)}
          title="Wishlist"
          icon={<Heart className="w-6 h-6" />}
        >
          <div className="space-y-4">
            {wishlistIds.length === 0 ? (
              <p className="text-center opacity-30 uppercase tracking-widest py-20 text-sm">Nothing saved yet</p>
            ) : (
              products.filter(p => wishlistIds.includes(p.id)).map(product => (
                <div key={product.id} className="flex items-center gap-4 p-3 bg-white/5 rounded-xl border border-white/5">
                  <img src={product.imageUrl} className="w-12 h-12 object-cover rounded-lg" />
                  <div className="flex-grow">
                    <h4 className="text-xs font-bold uppercase truncate">{product.name}</h4>
                    <p className="text-[10px] font-mono text-muted">{formatCurrency(product.price)}</p>
                  </div>
                  <button 
                    onClick={() => addToCart(product)}
                    className="p-2 bg-brand text-surface rounded-full"
                  >
                    <ShoppingBag className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </Drawer>

        {/* Footer Navigation */}
        <div className="fixed bottom-0 left-0 right-0 p-6 flex justify-center z-40 pointer-events-none">
          <div className="bg-surface/80 backdrop-blur-xl border border-white/10 rounded-full px-6 py-3 flex gap-8 pointer-events-auto shadow-2xl items-center">
            <button 
              onClick={() => setIsOrdersOpen(!isOrdersOpen)}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest hover:text-white/60 transition-colors"
            >
              <History className="w-4 h-4" />
              <span>Orders</span>
            </button>
            <div className="w-px h-4 bg-white/10" />
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted">
              <TrendingUp className="w-4 h-4" />
              <span>KDPZ MARKET</span>
            </div>
            {isAdmin && (
              <>
                <div className="w-px h-4 bg-white/10" />
                <button 
                  onClick={() => setIsHighlightModalOpen(true)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand hover:opacity-80"
                >
                  <Plus className="w-4 h-4" />
                  <span>Post Success</span>
                </button>
                <div className="w-px h-4 bg-white/10" />
                <button 
                  onClick={() => setIsAddNewsOpen(true)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-400 hover:opacity-80"
                >
                  <Newspaper className="w-4 h-4" />
                  <span>Post News</span>
                </button>
                <div className="w-px h-4 bg-white/10" />
                <button 
                  onClick={() => setIsManageAdminsOpen(true)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-emerald-400 hover:opacity-80"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Manage Admins</span>
                </button>
                <div className="w-px h-4 bg-white/10" />
                <button 
                  onClick={() => setIsAddProductOpen(true)}
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-400 hover:opacity-80"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Listing</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Post Progress Modal */}
        <AnimatePresence>
          {isHighlightModalOpen && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-surface/90 backdrop-blur-md flex items-center justify-center p-6"
            >
              <div className="glass-card max-w-sm w-full p-8 relative">
                <button onClick={() => setIsHighlightModalOpen(false)} className="absolute top-4 right-4 text-muted"><X /></button>
                <div className="flex items-center gap-3 mb-6">
                  <ShieldCheck className="text-brand w-6 h-6" />
                  <h2 className="text-xl font-black uppercase tracking-tighter italic">Post Community Success</h2>
                </div>
                
                <div className="space-y-4">
                  <input 
                    className="input-field w-full"
                    placeholder="Customer Name..."
                    value={highlightForm.userName}
                    onChange={e => setHighlightForm(p => ({...p, userName: e.target.value}))}
                  />
                  <input 
                    className="input-field w-full" 
                    placeholder="Card Name (e.g. Shiny Mew ex)"
                    value={highlightForm.cardName}
                    onChange={e => setHighlightForm(p => ({...p, cardName: e.target.value}))}
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setHighlightForm(p => ({...p, type: 'pull'}))}
                      className={cn("flex-grow py-2 rounded-lg text-xs font-bold tracking-widest border transition-all", highlightForm.type === 'pull' ? "bg-brand text-surface border-brand" : "border-edge text-muted")}
                    >PULL</button>
                    <button 
                      onClick={() => setHighlightForm(p => ({...p, type: 'purchase'}))}
                      className={cn("flex-grow py-2 rounded-lg text-xs font-bold tracking-widest border transition-all", highlightForm.type === 'purchase' ? "bg-brand text-surface border-brand" : "border-edge text-muted")}
                    >PURCHASE</button>
                  </div>
                  <button onClick={postHighlight} className="btn-primary w-full uppercase tracking-widest text-xs h-12 mt-4">Broadcast Success</button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Order History Overlay */}
        <AnimatePresence>
          {isOrdersOpen && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] bg-surface/95 backdrop-blur-md p-6 flex flex-col items-center justify-center"
            >
              <button 
                onClick={() => setIsOrdersOpen(false)}
                className="absolute top-8 right-8 p-3 bg-white/5 rounded-full"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="max-w-2xl w-full">
                <h2 className="text-4xl font-bold uppercase tracking-tighter mb-8 italic flex items-center gap-4">
                  <Package className="w-10 h-10" />
                  Order History
                </h2>
                
                <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-4">
                  {orderHistory.length === 0 ? (
                    <p className="text-muted uppercase tracking-widest">No previous orders found.</p>
                  ) : (
                    orderHistory.map(order => (
                      <div key={order.id} className="p-6 bg-white/5 rounded-2xl border border-white/10">
                        <div className="flex justify-between mb-4">
                          <span className="text-[10px] uppercase font-mono text-muted">ID: {order.id.slice(0, 8)}...</span>
                          <span className="bg-brand/10 text-brand text-[10px] px-2 py-1 rounded-full uppercase font-bold">{order.status}</span>
                        </div>
                        <div className="space-y-2 mb-4">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs uppercase tracking-tight">
                              <span>{item.name} x {item.quantity}</span>
                              <span className="font-mono">{formatCurrency(item.priceAtTime * item.quantity)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="pt-4 border-t border-white/10 flex justify-between items-center">
                          <span className="text-xs text-muted uppercase">Total</span>
                          <span className="text-lg font-mono">{formatCurrency(order.totalAmount)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ManageAdminsModal 
          isOpen={isManageAdminsOpen} 
          onClose={() => setIsManageAdminsOpen(false)} 
          currentUserEmail={currentUser?.email}
        />

        <AddProductModal 
          isOpen={isAddProductOpen}
          onClose={() => setIsAddProductOpen(false)}
          onProductAdded={() => {
            productService.getAll().then(p => p && setProducts(p as Product[]));
          }}
        />

        <AddNewsModal 
          isOpen={isAddNewsOpen}
          onClose={() => setIsAddNewsOpen(false)}
          onNewsAdded={() => {
            newsService.getAll().then(n => n && setNews(n as NewsItem[]));
          }}
        />
      </div>
    </Router>
  );
}

function Drawer({ isOpen, onClose, title, icon, children }: { isOpen: boolean, onClose: () => void, title: string, icon: any, children: any }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-surface/60 backdrop-blur-sm z-[100]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-surface border-l border-white/10 z-[101] p-8 flex flex-col shadow-2xl"
          >
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/5 rounded-lg">{icon}</div>
                <h2 className="text-xl font-bold uppercase tracking-tighter">{title}</h2>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white/5 rounded-full transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-grow overflow-hidden">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
