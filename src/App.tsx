/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Phone, ArrowRight, CheckCircle2, AlertCircle, Settings } from 'lucide-react';
import AdminPanel from './components/AdminPanel';

type RegistrationType = 'email' | 'phone';

const Logo = ({ className = "w-20 h-20" }: { className?: string }) => (
  <div className={`bg-[#FF0000] rounded-full flex items-center justify-center shadow-lg ${className}`}>
    <svg viewBox="0 0 100 100" className="w-4/5 h-4/5">
      <motion.g 
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
        style={{ originX: "50px", originY: "50px" }}
      >
        <g transform="translate(50,50)">
          {[0, 72, 144, 216, 288].map((angle) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <path 
                d="M 0,-6 C 15,-6 25,-16 25,-30" 
                fill="none" 
                stroke="white" 
                strokeWidth="8" 
                strokeLinecap="round" 
              />
              <circle cx="25" cy="-30" r="7" fill="white" />
            </g>
          ))}
        </g>
      </motion.g>
    </svg>
  </div>
);

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [regType, setRegType] = useState<RegistrationType>('email');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  const handleAdminAccess = () => {
    const pass = prompt('Enter Admin Password:');
    if (pass === 'admin123') {
      setShowAdmin(true);
    } else if (pass !== null) {
      alert('Incorrect password');
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePhone = (phone: string) => {
    // Strictly 10 digits
    const digits = phone.replace(/\D/g, '');
    return digits.length === 10;
  };

  const formatPhoneNumber = (input: string) => {
    // Remove all non-digits and limit to 10
    const digits = input.replace(/\D/g, '').slice(0, 10);
    
    if (digits.length === 0) return '';
    
    // Format as XXXXX XXXXX
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)} ${digits.slice(5, 10)}`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (regType === 'phone') {
      setValue(formatPhoneNumber(val));
    } else {
      setValue(val);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!value) {
      setError('Please enter your details');
      return;
    }

    if (regType === 'email' && !validateEmail(value)) {
      setError('Please enter a valid email address');
      return;
    }

    if (regType === 'phone' && !validatePhone(value)) {
      setError('Please enter a valid mobile number');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type: regType, value }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Registration failed');
      }

      setIsSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-3xl shadow-sm max-w-md w-full text-center border border-black/5"
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center">
              <CheckCircle2 className="text-emerald-500 w-10 h-10" />
            </div>
          </div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Registration Successful</h2>
          <p className="text-gray-500 mb-8">
            Thank you for joining Arriving Ahead. We'll be in touch soon with exciting updates.
          </p>
          <button 
            onClick={() => {
              setIsSubmitted(false);
              setValue('');
            }}
            className="w-full py-4 bg-black text-white rounded-2xl font-medium hover:bg-gray-800 transition-colors"
          >
            Done
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#F5F5F5] overflow-hidden font-sans">
      <AnimatePresence mode="wait">
        {showSplash ? (
          <motion.div
            key="splash"
            initial={{ y: 0 }}
            exit={{ y: '-100%' }}
            transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#b06b6b]"
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0, rotate: -220 }}
              animate={{ 
                scale: 1, 
                opacity: 1, 
                rotate: 0,
                y: [0, -8, 0]
              }}
              transition={{ 
                scale: { type: "spring", stiffness: 260, damping: 15, delay: 0.2 },
                rotate: { type: "spring", stiffness: 260, damping: 15, delay: 0.2 },
                opacity: { duration: 0.5, delay: 0.2 },
                y: { duration: 2, repeat: Infinity, ease: "easeInOut", delay: 1.2 }
              }}
            >
              <Logo className="w-32 h-32" />
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="min-h-screen flex flex-col items-center justify-center p-4"
          >
            {/* Logo Section */}
            <div className="mb-12 text-center">
              <div className="mx-auto mb-6 flex justify-center">
                <Logo className="w-24 h-24" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900 tracking-tight">Arriving Ahead</h1>
              <p className="text-xl text-gray-600 mt-3 font-medium">Something New is about to Arrive</p>
              <p className="text-gray-400 mt-1 text-sm">arrivingahead.online</p>
            </div>

            {/* Form Card */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-white p-8 rounded-3xl shadow-sm max-w-md w-full border border-black/5"
            >

        <div className="flex p-1 bg-gray-100 rounded-2xl mb-8">
          <button 
            onClick={() => { setRegType('email'); setError(''); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${regType === 'email' ? 'bg-white shadow-sm text-black' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Mail size={16} />
            Email
          </button>
          <button 
            onClick={() => { setRegType('phone'); setError(''); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${regType === 'phone' ? 'bg-white shadow-sm text-black' : 'text-gray-500 hover:text-gray-700'}`}
          >
            <Phone size={16} />
            Mobile
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 ml-1">
              {regType === 'email' ? 'Email Address' : 'Mobile Number'}
            </label>
            <div className="relative">
              <motion.input 
                whileFocus={{ scale: 1.01 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                type={regType === 'email' ? 'email' : 'tel'}
                value={value}
                onChange={handleInputChange}
                placeholder={regType === 'email' ? 'Enter your email address (e.g., name@example.com)' : 'Enter 10-digit mobile number'}
                maxLength={regType === 'phone' ? 11 : undefined}
                className={`w-full px-5 py-4 bg-gray-50 border rounded-2xl outline-none transition-all ${error ? 'border-red-500 ring-2 ring-red-500/10' : 'border-transparent focus:border-black focus:ring-2 focus:ring-black/5 shadow-sm focus:shadow-md'}`}
              />
              <AnimatePresence>
                {error && (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="flex items-center gap-2 mt-3 text-red-500 text-sm ml-1"
                  >
                    <AlertCircle size={14} />
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <motion.button 
            whileHover={{ scale: 1.02, boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)" }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isSubmitting}
            className="w-full py-4 bg-black text-white rounded-2xl font-medium flex items-center justify-center gap-2 hover:bg-gray-900 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Registering...</span>
              </div>
            ) : (
              <>
                Register Now
                <ArrowRight size={18} />
              </>
            )}
          </motion.button>
        </form>

        <p className="mt-8 text-center text-xs text-gray-400 leading-relaxed">
          By registering, you agree to our Terms of Service and Privacy Policy. 
          We'll use your {regType} to send you early access updates.
        </p>
      </motion.div>

      {/* Footer */}
      <footer className="mt-12 text-gray-400 text-sm flex flex-col items-center gap-4">
        <div>&copy; 2026 Arriving Ahead. All rights reserved.</div>
        <button 
          onClick={handleAdminAccess}
          className="p-2 hover:bg-gray-200 rounded-full transition-colors opacity-20 hover:opacity-100"
          title="Admin Access"
        >
          <Settings size={16} />
        </button>
      </footer>

      {showAdmin && <AdminPanel onClose={() => setShowAdmin(false)} />}
    </motion.div>
  )}
</AnimatePresence>
</div>
);
}
