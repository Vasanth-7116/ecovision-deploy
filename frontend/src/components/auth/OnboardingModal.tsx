import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuthStore } from '../../stores/useAuthStore';
import { ShieldCheck, Building, ArrowRight, CheckCircle2, Loader2, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

export const OnboardingModal = () => {
  const { user, completeOnboarding, isHydrated } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Only show if hydrated, logged in, and hasn't onboarded
    if (isHydrated && user && user.hasOnboarded === false) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsOpen(true);
    } else {
      setIsOpen(false);
    }
  }, [user, isHydrated]);

  if (!isOpen) return null;

  const handleComplete = async () => {
    setIsLoading(true);
    try {
      await completeOnboarding();
      toast.success('Onboarding complete. Welcome to EcoVision!');
      setIsOpen(false);
    } catch (err) {
      toast.error('Failed to save onboarding state');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    // We can just close the modal visually or actually mark it complete
    // For now, we will mark it complete so it doesn't nag them every reload
    handleComplete();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[var(--bg-overlay)] backdrop-blur-sm" />
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-lg glass-card border border-glass shadow-2xl overflow-hidden bg-surface"
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-glass bg-elevated/50">
          <h2 className="text-xl font-display font-bold text-white">Welcome Setup</h2>
          <button onClick={handleSkip} className="text-xs font-medium text-muted hover:text-white transition-colors flex items-center">
            Skip for now <X className="w-3 h-3 ml-1" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1 bg-overlay">
          <motion.div 
            className="h-full bg-accent"
            initial={{ width: '50%' }}
            animate={{ width: step === 1 ? '50%' : '100%' }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Content */}
        <div className="p-8">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center mb-6 border border-accent/20">
                  <ShieldCheck className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Confirm your role</h3>
                <p className="text-muted mb-6 text-sm">
                  You are signed in as a <strong className="text-white">{user?.role}</strong>.
                </p>
                <div className="bg-elevated border border-glass rounded-lg p-4 mb-8">
                  <h4 className="text-sm font-semibold text-white mb-2 flex items-center">
                    <CheckCircle2 className="w-4 h-4 text-accent mr-2" />
                    Your capabilities
                  </h4>
                  <ul className="text-sm text-muted space-y-2 ml-6 list-disc">
                    {user?.role === 'ADMIN' && <li>Manage campus settings and all users.</li>}
                    {user?.role === 'SUSTAINABILITY_OFFICER' && <li>Full write access, reports, and AI optimization tools.</li>}
                    {user?.role === 'STUDENT' && <li>Read-only metrics, chat assistant, and document library.</li>}
                  </ul>
                </div>
                <button 
                  onClick={() => setStep(2)}
                  className="w-full btn btn-primary py-3 flex justify-center"
                >
                  Continue <ArrowRight className="w-4 h-4 ml-2" />
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center mb-6 border border-accent/20">
                  <Building className="w-6 h-6 text-accent" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-2">Campus Selection</h3>
                <p className="text-muted mb-6 text-sm">
                  Confirm your primary campus dashboard view.
                </p>
                
                <div className="bg-elevated border border-accent rounded-lg p-4 mb-8 flex items-center gap-4 cursor-pointer hover:bg-overlay transition-colors">
                  <div className="w-10 h-10 rounded bg-base flex items-center justify-center border border-glass">
                    <Building className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <div className="text-white font-medium">Main Campus</div>
                    <div className="text-xs text-muted">Active Default</div>
                  </div>
                  <div className="ml-auto text-accent">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="flex gap-4">
                  <button onClick={() => setStep(1)} className="btn btn-ghost px-6">
                    Back
                  </button>
                  <button 
                    onClick={handleComplete}
                    disabled={isLoading}
                    className="flex-1 btn btn-primary py-3 flex justify-center"
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Get Started'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};
