import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Newspaper, Star, Package, TrendingUp, Calendar, Gavel, Trophy, Trash2 } from 'lucide-react';
import { Product, Highlight, NewsItem } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { format } from 'date-fns';
import { auctionService } from '../services/storeService';

interface NewsPageProps {
  products: Product[];
  highlights: Highlight[];
  news: NewsItem[];
  isAdmin?: boolean;
  onDeleteNews?: (id: string) => void;
}

export default function NewsPage({ products, highlights, news, isAdmin, onDeleteNews }: NewsPageProps) {
  const [auctions, setAuctions] = useState<any[]>([]);

  useEffect(() => {
    auctionService.getAll().then(data => {
      if (data) {
        setAuctions(data);
      }
    });
  }, []);

  // Format active auction campaigns as timeline events
  const activeAuctionEvents = auctions.map(auc => ({
    type: 'auction_active',
    data: auc,
    date: auc.createdAt || (auc.endsAt - 1000 * 60 * 45) // fallback to 45 mins before endsAt if createdAt is missing
  }));

  // Format concluded/ended auction campaigns as timeline events
  const endedAuctionEvents = auctions
    .filter(auc => auc.status === 'ended' || Date.now() > auc.endsAt)
    .map(auc => ({
      type: 'auction_ended',
      data: auc,
      date: auc.endsAt
    }));

  // Aggregate all events into a single timeline
  const timeline = [
    ...news.map(n => ({ type: 'news', data: n, date: n.date })),
    ...highlights.map(h => ({ type: 'highlight', data: h, date: typeof h.createdAt === 'number' ? h.createdAt : Date.now() })),
    ...products.slice(0, 5).map(p => ({ type: 'product', data: p, date: Date.now() - 3600000 * 24 })), // Mocking a date for products
    ...activeAuctionEvents,
    ...endedAuctionEvents
  ].sort((a, b) => b.date - a.date);

  return (
    <div className="pt-24 sm:pt-32 pb-20 px-4 sm:px-6 max-w-4xl mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-12"
      >
        <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter italic mb-4">The Feed.</h1>
        <p className="text-muted uppercase tracking-widest text-sm">Shop updates, pulls, and legendary picks.</p>
      </motion.div>

      <div className="space-y-12">
        {timeline.map((item, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="relative pl-12 border-l border-white/10"
          >
            <div className="absolute left-[-13px] top-0 w-6 h-6 bg-surface border border-white/20 rounded-full flex items-center justify-center">
              {item.type === 'news' && <Newspaper className="w-3 h-3 text-brand" />}
              {item.type === 'highlight' && <Star className="w-3 h-3 text-yellow-400" />}
              {item.type === 'product' && <Package className="w-3 h-3 text-blue-400" />}
              {item.type === 'auction_active' && <Gavel className="w-3 h-3 text-yellow-500" />}
              {item.type === 'auction_ended' && <Trophy className="w-3 h-3 text-emerald-400" />}
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-mono text-muted uppercase">
                {format(item.date, 'MMM dd, yyyy • HH:mm')}
              </span>
              
              {item.type === 'news' && (
                <div className="glass-card p-6 relative">
                  {isAdmin && onDeleteNews && (
                    <button 
                      onClick={() => onDeleteNews((item.data as NewsItem).id)}
                      className="absolute top-4 right-4 p-2 rounded-full bg-red-500/90 text-white border border-red-500 hover:bg-red-600 transition-transform hover:scale-110 active:scale-95 z-20 shadow-lg"
                      title="Delete News Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <h3 className="text-xl font-bold uppercase mb-2 pr-10">{(item.data as NewsItem).title}</h3>
                  <p className="text-muted text-sm leading-relaxed">{(item.data as NewsItem).content}</p>
                </div>
              )}

              {item.type === 'highlight' && (
                <div className="glass-card p-6 bg-brand/5 border-brand/20">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-brand/20 flex items-center justify-center text-brand">
                      <TrendingUp className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold uppercase italic">{(item.data as Highlight).userName} PULLED A BANGER!</h3>
                      <p className="text-sm text-brand font-medium tracking-tight">
                        Just pulled <span className="underline italic">{(item.data as Highlight).cardName}</span> from a fresh pack!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {item.type === 'product' && (
                <div className="glass-card p-6 border-white/5">
                  <div className="flex gap-4">
                    <img src={(item.data as Product).imageUrl} className="w-20 h-20 object-cover rounded-lg" />
                    <div>
                      <h3 className="text-lg font-bold uppercase italic">Back in stock!</h3>
                      <p className="text-sm text-muted">
                        New inventory for <span className="text-brand font-bold">{(item.data as Product).name}</span>. 
                        Only {(item.data as Product).stock} available!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {item.type === 'auction_active' && (
                <div className="glass-card p-6 border-yellow-500/20 bg-yellow-500/[0.01]">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {item.data.imageUrl && (
                      <img src={item.data.imageUrl} className="w-16 h-20 object-cover rounded-lg border border-white/5 self-start" />
                    )}
                    <div>
                      <span className="bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider mb-2 inline-block">
                        📢 Live Bidding Available
                      </span>
                      <h3 className="text-lg font-bold uppercase italic text-white">{item.data.cardName}</h3>
                      <p className="text-xs text-muted mt-1 leading-relaxed">
                        A competitive bidding epoch has opened for this rare card (Set: <span className="text-white font-semibold">{item.data.set || 'KDPZ expansion'}</span>, Rarity: <span className="text-brand font-semibold">{item.data.rarity || 'Secret Rare'}</span>).
                        Starting at <span className="text-yellow-400 font-mono font-bold">{item.data.startingBid} KDPEZO</span>, the current leading bid is <span className="text-yellow-400 font-mono font-bold">{item.data.currentBid || item.data.startingBid} KDPEZO</span>.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {item.type === 'auction_ended' && (
                <div className="glass-card p-6 border-emerald-500/20 bg-emerald-500/[0.01]">
                  <div className="flex flex-col sm:flex-row gap-4">
                    {item.data.imageUrl && (
                      <img src={item.data.imageUrl} className="w-16 h-20 object-cover rounded-lg border border-white/5 self-start grayscale" />
                    )}
                    <div>
                      <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider mb-2 inline-block">
                        🏁 Auction Completed
                      </span>
                      <h3 className="text-lg font-bold uppercase italic text-white">{item.data.cardName}</h3>
                      <p className="text-xs text-muted mt-1 leading-relaxed border-t border-white/5 pt-2">
                        {item.data.highestBidderId ? (
                          <>
                            Bidding is officially over! The glorious victor is <span className="text-emerald-400 font-black uppercase tracking-tight">{item.data.highestBidderName}</span> with a winning outlay of <span className="text-yellow-400 font-mono font-bold">{item.data.currentBid} KDPEZO</span>! 🏆
                          </>
                        ) : (
                          <>
                            Bidding epoch closed with no collector bids placed. This item has been returned to the repository archives.
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
