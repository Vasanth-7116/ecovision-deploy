import { useState } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft } from 'lucide-react';

export const ForgotPassword = () => {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-base px-4">
      <div className="absolute inset-0 aurora-bg opacity-30 pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="w-full max-w-md glass-card p-8 relative z-10"
      >
        <Link to="/login" className="inline-flex items-center text-xs text-muted hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-3 h-3 mr-1" /> Back to Login
        </Link>

        {submitted ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-accent/20 text-accent flex items-center justify-center mx-auto mb-4 border border-accent/30 shadow-glow">
              <Mail className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-display font-bold text-white mb-2">Check your inbox</h2>
            <p className="text-muted text-sm">We've sent a password reset link to your email.</p>
          </div>
        ) : (
          <>
            <h1 className="text-3xl font-display font-bold text-white mb-2">Reset Password</h1>
            <p className="text-muted text-sm mb-6">Enter your email and we'll send you a recovery link.</p>
            
            <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">Email address</label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within:text-accent transition-colors" />
                  <input type="email" required className="input pl-11" placeholder="you@university.edu" />
                </div>
              </div>
              <button type="submit" className="w-full btn btn-primary py-3 flex justify-center mt-2">
                Send Reset Link <ArrowRight className="w-4 h-4 ml-2" />
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
};
