import { motion } from 'motion/react';
import { Heart, Shovel as ShoppingCart, Package, Layers, Trash2 } from 'lucide-react';
import { Product } from '../types';
import { formatCurrency, cn } from '../lib/utils';

interface ProductCardProps {
  product: Product;
  onAddToCart: (p: Product) => void;
  onToggleWishlist: (id: string) => void;
  isWishlisted: boolean;
  key?: string | number;
  isAdmin?: boolean;
  onDelete?: (id: string) => void;
}

export function ProductCard({ product, onAddToCart, onToggleWishlist, isWishlisted, isAdmin, onDelete }: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="glass-card group relative flex flex-col h-full"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-white/5">
        <img 
          src={product.imageUrl || 'https://images.unsplash.com/photo-1613771404721-1f92d799e49f?q=80&w=800&auto=format&fit=crop'} 
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {isAdmin && onDelete && (
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onDelete(product.id);
            }}
            className="absolute top-4 left-4 p-2 rounded-full bg-red-500/90 text-white border border-red-500 hover:bg-red-600 transition-transform hover:scale-110 active:scale-95 z-20 shadow-lg"
            title="Delete Listing"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}

        <button 
          onClick={() => onToggleWishlist(product.id)}
          className="absolute top-4 right-4 p-2 rounded-full bg-surface/40 backdrop-blur-md border border-white/10 text-brand transition-transform hover:scale-110 active:scale-95"
        >
          <Heart className={cn("w-5 h-5", isWishlisted && "fill-brand")} />
        </button>

        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/60 backdrop-blur-[2px]">
            <span className="bg-brand text-surface px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-grow">
        <div className="flex items-start justify-between mb-2">
          <div>
            <span className="text-[10px] uppercase tracking-[0.2em] text-muted mb-1 block">
              {product.set} • {product.rarity}
            </span>
            <h3 className="font-medium text-lg leading-tight uppercase line-clamp-2">
              {product.name}
            </h3>
          </div>
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs text-muted uppercase tracking-wider">Price</span>
            <span className="text-lg font-mono">{formatCurrency(product.price)}</span>
          </div>
          
          <button 
            disabled={isOutOfStock}
            onClick={() => onAddToCart(product)}
            className="p-3 rounded-full bg-brand/5 border border-white/10 hover:bg-brand hover:text-surface transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="w-5 h-5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
