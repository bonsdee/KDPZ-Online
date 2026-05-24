import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Newspaper, Loader2, Image as ImageIcon } from 'lucide-react';
import { newsService } from '../services/storeService';
import { toast } from './ToastContainer';

interface AddNewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNewsAdded: () => void;
}

export function AddNewsModal({ isOpen, onClose, onNewsAdded }: AddNewsModalProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Please provide both title and content.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Prompt/Modal based confirmation toast
      const confirmed = await toast.confirm("Publish this news bulletin to the active feed?", {
        type: 'info',
        title: 'Publish News Entry',
        confirmText: 'Publish Bulletin',
        cancelText: 'Draft Stage'
      });

      if (!confirmed) {
        setSubmitting(false);
        return;
      }

      await newsService.create({
        title: title.trim(),
        content: content.trim(),
        imageUrl: imageUrl.trim() || undefined
      });

      toast.success("News bulletin successfully broadcasted!");
      
      setTitle('');
      setContent('');
      setImageUrl('');
      
      onNewsAdded();
      onClose();
    } catch (e: any) {
      setError(e.message || "An error occurred while publishing news.");
      toast.error("Failed to showcase news.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop wrapper */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Modal Container */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className="relative w-full max-w-xl bg-zinc-950 border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-10 font-sans"
          >
            {/* Top decorative gradient glow limit */}
            <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

            {/* Header portion */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 bg-zinc-950">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                  <Newspaper className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg font-black uppercase italic tracking-tight text-white flex items-center gap-2">
                    Dispatch News Bulletin
                  </h2>
                  <p className="text-xs text-zinc-400">Broadcast events, alerts and general stock updates for collectors.</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-1 px-1.5 rounded-lg border border-white/5 bg-white/5 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                title="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Container */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && (
                <div className="p-3.5 rounded-xl border border-red-500/20 bg-red-950/15 text-xs text-red-400 font-medium">
                  ⚠️ {error}
                </div>
              )}

              {/* Title Section */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-black uppercase tracking-widest text-zinc-400 block">
                  Bulletin Title
                </label>
                <input 
                  type="text"
                  required
                  placeholder="e.g., Midnight restock of Stellar Crown Booster Boxes!"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl font-medium text-sm text-white bg-zinc-950 border border-white/10 focus:border-blue-500 focus:outline-none transition-all placeholder:text-zinc-600"
                />
              </div>

              {/* Cover Image Section */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-black uppercase tracking-widest text-zinc-400 block flex justify-between">
                  <span>Cover Banner URL (Optional)</span>
                  <span className="text-zinc-500 lowercase font-normal">unsplash or image link</span>
                </label>
                <div className="relative">
                  <input 
                    type="url"
                    placeholder="https://images.unsplash.com/..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full h-11 pl-11 pr-4 rounded-xl font-medium text-sm text-white bg-zinc-950 border border-white/10 focus:border-blue-500 focus:outline-none transition-all placeholder:text-zinc-600"
                  />
                  <ImageIcon className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
                </div>
                {imageUrl && (
                  <div className="mt-2.5 rounded-xl overflow-hidden border border-white/5 aspect-[21/9] bg-zinc-900 flex items-center justify-center">
                    <img 
                      src={imageUrl} 
                      alt="Banner Preview" 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </div>

              {/* Content Section */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-black uppercase tracking-widest text-zinc-400 block">
                  News Body Content
                </label>
                <textarea 
                  required
                  rows={4}
                  placeholder="Detail the update, promotion, or restock metrics here..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full p-4 rounded-xl font-medium text-sm text-white bg-zinc-950 border border-white/10 focus:border-blue-500 focus:outline-none transition-all placeholder:text-zinc-600 resize-none leading-relaxed"
                />
              </div>

              {/* Controls */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 h-11 rounded-xl text-[10px] font-bold uppercase tracking-widest text-zinc-400 bg-white/5 hover:bg-white/10 hover:text-white transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 h-11 rounded-xl text-[10px] font-black uppercase tracking-widest text-white bg-blue-600 hover:bg-blue-500 border border-blue-400 flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Broadcasting...
                    </>
                  ) : (
                    "Publish Bulletin"
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
