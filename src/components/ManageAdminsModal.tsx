import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldCheck, Trash2, UserPlus, Loader2 } from 'lucide-react';
import { adminEmailService } from '../services/storeService';
import { toast } from './ToastContainer';

interface ManageAdminsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail: string | null | undefined;
}

export function ManageAdminsModal({ isOpen, onClose, currentUserEmail }: ManageAdminsModalProps) {
  const [emails, setEmails] = useState<string[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEmails = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await adminEmailService.getAll();
      setEmails(list);
    } catch (e: any) {
      setError(e.message || "Failed to load administrators list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEmails();
      setNewEmail('');
      setError(null);
    }
  }, [isOpen]);

  const handleAddEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = newEmail.trim().toLowerCase();
    if (!targetEmail) return;
    if (emails.includes(targetEmail) || targetEmail === 'jibonsayness@gmail.com') {
      setError("This email is already an administrator.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await adminEmailService.add(targetEmail, currentUserEmail || 'unknown-admin');
      setNewEmail('');
      await fetchEmails();
    } catch (e: any) {
      setError(e.message || "An error occurred while adding the administrator.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveEmail = async (emailToRemove: string) => {
    if (emailToRemove === 'jibonsayness@gmail.com') {
      setError("The default seed administrator cannot be removed.");
      return;
    }
    const isConfirmed = await toast.confirm(`Are you sure you want to revoke admin authority for ${emailToRemove}?`, {
      type: 'warning',
      title: 'Revoke Admin Access',
      confirmText: 'Revoke Privilege',
      cancelText: 'Retain Admin'
    });
    if (!isConfirmed) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await adminEmailService.remove(emailToRemove);
      await fetchEmails();
    } catch (e: any) {
      setError(e.message || "An error occurred while removing the administrator.");
    } finally {
      setLoading(false);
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
          className="glass-card max-w-md w-full p-6 sm:p-8 relative bg-zinc-900 border border-white/10 rounded-3xl"
        >
          <button 
            type="button"
            onClick={onClose} 
            className="absolute top-4 right-4 p-2 ring-1 ring-white/10 bg-white/5 rounded-full hover:bg-white/10 transition-colors text-muted hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-3 mb-6">
            <ShieldCheck className="text-emerald-400 w-6 h-6 animate-pulse" />
            <div>
              <h2 className="text-lg font-black uppercase tracking-tight font-mono text-white">Administrator Panel</h2>
              <p className="text-[10px] uppercase font-mono tracking-widest text-muted">Manage Access Whitelists</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-mono">
              {error}
            </div>
          )}

          {/* Form to add New Email */}
          <form onSubmit={handleAddEmail} className="mb-6">
            <label className="text-xs uppercase tracking-widest text-muted block mb-1.5 ml-1 font-bold">Add Admin Email</label>
            <div className="flex gap-2">
              <input 
                type="email" 
                placeholder="e.g. trainer.ash@gmail.com" 
                required
                className="input-field flex-grow h-11 text-xs font-mono text-white bg-black/40 border border-white/5 placeholder-muted-foreground px-4 rounded-xl"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                disabled={submitting}
              />
              <button 
                type="submit" 
                disabled={submitting || !newEmail}
                className="bg-emerald-500 text-zinc-950 font-bold uppercase text-[10px] tracking-widest px-4 rounded-xl hover:bg-emerald-400 disabled:opacity-50 transition-colors flex items-center gap-1.5 h-11"
              >
                {submitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Authorize</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Current Administrators List */}
          <div>
            <label className="text-xs uppercase tracking-widest text-muted block mb-3 ml-1 font-bold">Current Team</label>
            {loading ? (
              <div className="py-6 flex justify-center text-muted">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {/* Seed admin */}
                <div className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl">
                  <span className="text-xs font-mono text-white select-all">jibonsayness@gmail.com</span>
                  <span className="text-[9px] uppercase font-bold tracking-widest text-brand px-2 py-0.5 bg-brand/10 border border-brand/25 rounded-full">
                    Founder
                  </span>
                </div>

                {emails.filter(e => e !== 'jibonsayness@gmail.com').map(email => (
                  <div key={email} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl hover:border-white/10 transition-colors">
                    <span className="text-xs font-mono text-muted select-all hover:text-white transition-colors">{email}</span>
                    <button 
                      type="button"
                      onClick={() => handleRemoveEmail(email)}
                      className="text-red-400 hover:text-red-300 p-1.5 rounded-lg hover:bg-red-500/5 transition-colors"
                      title="Revoke admin authorization"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {emails.filter(e => e !== 'jibonsayness@gmail.com').length === 0 && (
                  <div className="py-4 text-center text-[11px] text-muted-foreground font-mono">
                    No custom administrators registered.
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
