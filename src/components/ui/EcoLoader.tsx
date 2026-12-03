import React from 'react';
import { motion } from 'motion/react';

interface EcoLoaderProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  dark?: boolean;
}

export const EcoLoader: React.FC<EcoLoaderProps> = ({
  label = 'Memuat NeuroCycle...',
  sublabel = 'AI Waste Bank & Circular Economy',
  fullScreen = false,
  dark = false,
}) => {
  const content = (
    <div className="flex flex-col items-center justify-center text-center px-6 py-8">
      <div className="relative w-24 h-24 flex items-center justify-center mb-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          className={`absolute inset-0 rounded-full border-2 border-dashed ${
            dark ? 'border-[#10b981]/50' : 'border-[#10b981]/45'
          }`}
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.55, 0.9, 0.55] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className={`absolute inset-2 rounded-full ${
            dark ? 'bg-[#10b981]/15' : 'bg-[#ECF8F3]'
          }`}
        />
        <motion.div
          animate={{ y: [0, -3, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className={`relative w-14 h-14 rounded-2xl p-2 flex items-center justify-center shadow-sm border ${
            dark ? 'bg-stone-800 border-stone-700' : 'bg-white border-stone-200/80'
          }`}
        >
          <img
            src="/logo_NeuroCycle.webp"
            alt="NeuroCycle"
            className="w-full h-full object-contain"
          />
        </motion.div>
      </div>

      <p className={`text-sm font-display font-bold ${dark ? 'text-white' : 'text-[#333333]'}`}>
        {label}
      </p>
      {sublabel && (
        <p className={`text-xs mt-1 ${dark ? 'text-stone-400' : 'text-stone-500'}`}>
          {sublabel}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${dark ? 'bg-stone-900' : 'bg-[#fafaf9]'}`}>
        {content}
      </div>
    );
  }

  return content;
};

export default EcoLoader;
