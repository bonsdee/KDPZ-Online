import { motion } from 'motion/react';
import { Sparkles, Trophy } from 'lucide-react';
import { Highlight } from '../types';
import { cn } from '../lib/utils';

interface HighlightFeedProps {
  highlights: Highlight[];
}

export function HighlightFeed({ highlights }: HighlightFeedProps) {
  if (highlights.length === 0) return null;

  // Duplicate for smooth marquee effect if there are few items
  const items = highlights.length < 10 ? [...highlights, ...highlights] : highlights;

  return (
    <div className="w-full border-y border-white/10 bg-white/[0.02] py-4 overflow-hidden relative group">
      <div className="flex items-center gap-4 mb-2 px-6">
        <Sparkles className="w-4 h-4 text-brand" />
        <span className="text-[10px] uppercase tracking-[0.3em] font-bold">Community Highs</span>
      </div>
      
      <motion.div 
        animate={{ x: [0, -1000] }}
        transition={{ 
          duration: 30, 
          repeat: Infinity, 
          ease: "linear" 
        }}
        className="flex gap-8 whitespace-nowrap px-6"
      >
        {items.map((h, i) => (
          <div key={`${h.id}-${i}`} className="flex items-center gap-3">
            <div className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center",
              h.type === 'pull' ? "bg-brand/20 text-brand" : "bg-blue-500/20 text-blue-400"
            )}>
              <Trophy className="w-4 h-4" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold uppercase italic">
                {h.userName} pulled {h.cardName}!
              </span>
              <span className="text-[10px] text-muted uppercase tracking-wider">
                {h.type === 'pull' ? 'Massive Pull' : 'Legendary Pick'}
              </span>
            </div>
            <div className="w-1.5 h-1.5 rounded-full bg-white/10 mx-4" />
          </div>
        ))}
      </motion.div>

      <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-surface to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-surface to-transparent z-10 pointer-events-none" />
    </div>
  );
}
