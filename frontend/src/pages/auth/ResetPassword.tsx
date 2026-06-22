import { useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Lock, ArrowRight } from 'lucide-react';

export const ResetPassword = () => {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-base px-4">
      <div className="absolute inset-0 aurora-bg opacity-30 pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="w-full max-w-md glass-card p-8 relative z-10"
      >
        {submitted ? (
          <div className="text-center py-8">
            <h2 className="text-2xl font-display font-bold text-white mb-2">Password Reset</h2>
            <p className="text-muted text-sm mb-6">Your password has been successfully updated.</p>
            <Link to="/login" className="btn btn-primary px-6">Return to Login</Link>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-display font-bold text-white mb-2">Set new password</h1>
            <p className="text-muted text-sm mb-6">Please enter a new password for your account.</p>
            
            <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">New Password</label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within:text-accent transition-colors" />
                  <input type="password" required className="input pl-11" placeholder="••••••••" minLength={8} />
                </div>
              </div>
              <button type="submit" className="w-full btn btn-primary py-3 flex justify-center mt-2">
                Update Password <ArrowRight className="w-4 h-4 ml-2" />
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
};
