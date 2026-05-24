import { motion, AnimatePresence } from 'motion/react';
import { X, ShieldAlert, ShieldCheck, ChevronDown, ChevronUp, Copy, Check, ExternalLink, Sparkles, User, Info } from 'lucide-react';
import { useState } from 'react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginGoogle: () => Promise<void>;
  onLoginDemo: () => void;
  isLoggingIn: boolean;
  projectId: string;
}

export function AuthModal({ isOpen, onClose, onLoginGoogle, onLoginDemo, isLoggingIn, projectId }: AuthModalProps) {
  const [showTroubleshoot, setShowTroubleshoot] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const devUrl = "ais-dev-wbnkfjkcr2vx3e2cuk56zq-789579576635.asia-east1.run.app";
  const sharedUrl = "ais-pre-wbnkfjkcr2vx3e2cuk56zq-789579576635.asia-east1.run.app";

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          id="auth-backdrop"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="bg-white dark:bg-[#121218] text-[#0F172A] dark:text-white w-full max-w-lg rounded-2xl border border-edge/80 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden relative z-10 flex flex-col max-h-[90vh]"
          id="auth-modal-content"
        >
          {/* Header */}
          <div className="p-6 border-b border-edge flex justify-between items-center bg-zinc-50 dark:bg-zinc-950/40">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500 animate-pulse" />
              <h2 className="font-extrabold text-lg uppercase tracking-tight font-mono">Collector Login Center</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer text-muted hover:text-brand"
              id="close-auth-modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            <div className="text-center space-y-2">
              <p className="text-sm text-muted">
                Choose an authentication method below to start collecting trading cards, participating in real-time auctions, and spinning the Fortune Wheel.
              </p>
            </div>

            {/* Login Action Buttons */}
            <div className="space-y-3">
              {/* Google Sign-in */}
              <button
                onClick={onLoginGoogle}
                disabled={isLoggingIn}
                className="w-full flex items-center justify-center gap-3 bg-[#4285F4] hover:bg-[#357ae8] text-white py-3.5 px-6 rounded-xl font-bold text-sm shadow-md transition-all duration-200 transform active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                id="google-signin-btn"
              >
                {isLoggingIn ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" strokeMiterlimit="10" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                )}
                <span className="tracking-wider uppercase text-xs">Sign In with Google</span>
              </button>

              {/* Guest/Demo Sign-in */}
              <button
                onClick={() => {
                  onLoginDemo();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-3 bg-brand text-surface hover:opacity-90 py-3.5 px-6 rounded-xl font-bold text-sm shadow-md transition-all duration-200 transform active:scale-[0.98] cursor-pointer"
                id="demo-signin-btn"
              >
                <div className="w-5 h-5 rounded-full bg-surface/20 flex items-center justify-center">
                  <User className="w-3.5 h-3.5 text-surface" />
                </div>
                <span className="tracking-wider uppercase text-xs">Enter as Demo Guest (Bypass)</span>
              </button>
            </div>

            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 flex gap-3 text-xs text-amber-700 dark:text-amber-300">
              <Info className="w-5 h-5 shrink-0 text-amber-500" />
              <div>
                <p className="font-semibold mb-1">Testing inside the browser iframe?</p>
                <p className="leading-relaxed">
                  Popup sign-ins are frequently blocked inside sandboxed web previews due to cookie partition constraints. We highly recommend using the <strong>Demo Guest Bypass</strong> for instant preview testing, or open the app in a <strong>new browser tab</strong>.
                </p>
              </div>
            </div>

            {/* Troubleshooting expandable box */}
            <div className="border border-edge rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950/20">
              <button
                onClick={() => setShowTroubleshoot(!showTroubleshoot)}
                className="w-full p-4 flex justify-between items-center text-xs font-bold uppercase tracking-wider text-muted hover:text-brand transition-colors cursor-pointer"
                id="toggle-instructions-btn"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-brand animate-pulse" />
                  How to Fix Google Login Failure
                </span>
                {showTroubleshoot ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              <AnimatePresence>
                {showTroubleshoot && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t border-edge/60 text-xs px-4 pb-4 space-y-4"
                  >
                    <div className="space-y-1.5 pt-3">
                      <p className="font-bold text-brand uppercase tracking-wide">1. Open in a New Tab</p>
                      <p className="text-muted leading-relaxed">
                        Click the **"Open App in New Tab"** arrow button on the top right toolbar of Google AI Studio. This gets around iframe cookie security rules.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <p className="font-bold text-brand uppercase tracking-wide">2. Authorize App Domains in Firebase</p>
                      <p className="text-muted leading-relaxed">
                        Go to your <strong>Firebase Console &gt; Authentication &gt; Settings &gt; Authorized Domains</strong> and add both domains so Google allows authentication:
                      </p>

                      <div className="space-y-1.5 bg-white dark:bg-[#181822] p-2.5 rounded-lg border border-edge font-mono">
                        <div className="flex items-center justify-between gap-2 p-1 border-b border-edge/30">
                          <span className="truncate text-[10px] text-brand select-all">{devUrl}</span>
                          <button
                            onClick={() => handleCopy(devUrl)}
                            className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded transition-colors text-muted hover:text-brand"
                            title="Copy Domain"
                          >
                            {copiedText === devUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-2 p-1">
                          <span className="truncate text-[10px] text-brand select-all">{sharedUrl}</span>
                          <button
                            onClick={() => handleCopy(sharedUrl)}
                            className="p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded transition-colors text-muted hover:text-brand"
                            title="Copy Domain"
                          >
                            {copiedText === sharedUrl ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>

                      {projectId && (
                        <a
                          href={`https://console.firebase.google.com/project/${projectId}/authentication/providers`}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1.5 text-indigo-500 hover:text-indigo-600 font-bold hover:underline py-1"
                        >
                          Open Firebase Auth Console
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-zinc-50 dark:bg-zinc-950/40 border-t border-edge text-center select-none flex items-center justify-center gap-1.5 text-[10px] text-muted font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            SECURE INTEGRAL END-TO-END VERIFICATION
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
