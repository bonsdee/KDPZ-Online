import { motion, AnimatePresence } from 'motion/react';
import { Search, ShoppingBag, Heart, User, X, Menu, Package2, Sun, Moon } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';

interface NavbarProps {
  cartCount: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenUser: () => void;
  user: any;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Navbar({ cartCount, onOpenCart, onOpenWishlist, onOpenUser, user, theme, onToggleTheme }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const currentPath = location.pathname;

  // Handle scroll precisely using a standard React hook
  useState(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  });

  const navLinks = [
    { name: 'Shop', path: '/' },
    { name: 'News', path: '/news' },
    { name: 'Auctions', path: '/auctions' },
    { name: 'Binder', path: '/binder' },
    { name: 'Spin 🎡', path: '/wheel' }
  ];

  return (
    <>
      <nav className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b",
        isScrolled ? "bg-surface/80 backdrop-blur-xl border-edge py-3.5" : "bg-transparent border-transparent py-5"
      )}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-full bg-brand flex items-center justify-center text-surface transition-transform group-hover:rotate-12">
              <Package2 className="w-6 h-6" />
            </div>
            <span className="text-2xl font-bold tracking-tighter uppercase italic">
              KDPZ
            </span>
          </Link>

          {/* Desktop Navigation Link Pill Pill Container */}
          <div className="hidden md:flex items-center gap-2 bg-black/5 dark:bg-white/[0.03] p-1.5 rounded-full border border-edge">
            {navLinks.map((link) => {
              const isActive = currentPath === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    "text-xs uppercase tracking-widest transition-all duration-300 py-1.5 px-4 rounded-full font-bold relative select-none",
                    isActive
                      ? "text-surface bg-brand shadow-md font-black scale-105"
                      : "text-muted hover:text-brand hover:bg-brand/5"
                  )}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              onClick={onToggleTheme}
              className="p-2 hover:bg-white/5 rounded-full transition-all relative flex items-center justify-center cursor-pointer select-none"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-6 h-6 text-yellow-500 hover:rotate-45 transition-transform duration-300" />
              ) : (
                <Moon className="w-6 h-6 text-brand hover:-rotate-[15deg] transition-transform duration-300" />
              )}
            </button>

            <button 
              onClick={onOpenWishlist}
              className="p-2 hover:bg-white/5 rounded-full transition-colors relative flex items-center justify-center cursor-pointer"
            >
              <Heart className="w-6 h-6" />
            </button>
            
            <button 
              onClick={onOpenCart}
              className="p-2 hover:bg-white/5 rounded-full transition-colors relative flex items-center justify-center cursor-pointer"
            >
              <ShoppingBag className="w-6 h-6" />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute top-0 right-0 w-4 h-4 bg-brand text-surface text-[10px] font-bold rounded-full flex items-center justify-center"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button 
              onClick={onOpenUser}
              className="hidden sm:flex items-center gap-2 p-1 pl-3 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-colors"
            >
              <span className="text-xs font-medium uppercase tracking-wider">
                {user ? user.displayName?.split(' ')[0] : 'Sign In'}
              </span>
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border border-white/5">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5" />
                )}
              </div>
            </button>

            {/* Mobile menu responsive hamburger trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 md:hidden hover:bg-white/5 rounded-full transition-colors relative flex items-center justify-center cursor-pointer"
              title="Menu Options"
            >
              {isMobileMenuOpen ? <X className="w-6.5 h-6.5 text-brand" /> : <Menu className="w-6.5 h-6.5 text-brand" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer Slide-over Panel Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            {/* Backdrop filter overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
            />
            
            {/* Slide-over menu body */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-80 bg-surface border-l border-edge z-50 p-6 pt-24 flex flex-col justify-between md:hidden shadow-2xl"
            >
              <div className="space-y-6">
                <span className="text-[10px] font-mono uppercase tracking-widest text-muted block mb-2 font-black">
                  Navigation Sectors
                </span>
                <div className="flex flex-col gap-3">
                  {navLinks.map((link) => {
                    const isActive = currentPath === link.path;
                    return (
                      <Link
                        key={link.path}
                        to={link.path}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          "text-sm uppercase tracking-widest py-3 px-5 rounded-xl font-black transition-all flex items-center gap-3 border",
                          isActive
                            ? "bg-brand text-surface border-brand shadow-lg scale-[1.01]"
                            : "bg-black/5 dark:bg-white/[0.03] border-edge text-brand hover:bg-brand/5"
                        )}
                      >
                        {link.name}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Bottom user status controls */}
              <div className="border-t border-edge pt-6 space-y-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-muted block font-black">
                  Session Credentials
                </span>
                <button 
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenUser();
                  }}
                  className="w-full flex items-center gap-3.5 p-3.5 bg-black/5 dark:bg-white/[0.03] border border-edge rounded-2xl hover:bg-brand/5 active:scale-[0.98] transition-all text-left"
                >
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center overflow-hidden border border-edge">
                    {user?.photoURL ? (
                      <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-grow">
                    <p className="text-xs font-black uppercase tracking-wider text-brand">
                      {user ? (user.displayName || 'Trainer Base') : 'Guest Account'}
                    </p>
                    <p className="text-[9px] font-mono text-muted uppercase tracking-wide">
                      {user ? 'Tap to logoff session' : 'Tap to sign in / signup'}
                    </p>
                  </div>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
