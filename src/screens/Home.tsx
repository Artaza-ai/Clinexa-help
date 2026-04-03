import { useState } from 'react';
import { motion } from 'motion/react';
import { PhoneCall, Settings, BookOpen, PlayCircle } from 'lucide-react';
import { useAppStore } from '../store';
import { Modal } from '../components/Modal';

export default function Home() {
  const { startEmergency, language, isDemoMode, toggleDemoMode, toggleLearnMode } = useAppStore();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white p-6 relative">
      <Modal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
        title="Settings" 
        message={`Current Language: ${language.toUpperCase()}. In a full app, you would select your language here.`} 
      />
      
      {/* Demo Mode Badge */}
      <div className="absolute top-6 left-6 z-10">
        <button 
          onClick={toggleDemoMode}
          className={`flex items-center space-x-2 px-3 py-1.5 rounded-full border transition-all ${isDemoMode ? 'bg-blue-600/20 border-blue-500 text-blue-400' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}
        >
          <PlayCircle size={14} className={isDemoMode ? 'animate-pulse' : ''} />
          <span className="text-[10px] font-black uppercase tracking-widest">
            {isDemoMode ? 'Demo Mode ON' : 'Demo Mode OFF'}
          </span>
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center space-y-12">
        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={startEmergency}
          className={`w-64 h-64 rounded-full flex flex-col items-center justify-center space-y-4 border-4 transition-all duration-500 ${isDemoMode ? 'bg-blue-600 shadow-[0_0_60px_rgba(37,99,235,0.5)] border-blue-500/30' : 'bg-red-600 shadow-[0_0_60px_rgba(220,38,38,0.5)] border-red-500/30'}`}
        >
          <PhoneCall size={64} className="text-white animate-pulse" />
          <span className="text-3xl font-bold tracking-wider text-center uppercase leading-tight">
            {isDemoMode ? 'Start Demo' : 'Emergency Help'}
          </span>
        </motion.button>

        <p className="text-zinc-400 text-center text-sm px-8">
          {isDemoMode ? 'Practice life-saving skills in a safe, simulated environment.' : 'Tap for instant AI-guided life-saving instructions.'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-auto">
        <button 
          onClick={() => toggleLearnMode(true)}
          className="flex flex-col items-center justify-center p-4 rounded-2xl bg-zinc-900 border border-zinc-800 active:bg-zinc-800 transition-colors"
        >
          <BookOpen size={24} className="text-zinc-400 mb-2" />
          <span className="text-sm font-medium text-zinc-300">Learn First Aid</span>
        </button>
        <button onClick={() => setIsSettingsOpen(true)} className="flex flex-col items-center justify-center p-4 rounded-2xl bg-zinc-900 border border-zinc-800 active:bg-zinc-800 transition-colors">
          <Settings size={24} className="text-zinc-400 mb-2" />
          <span className="text-sm font-medium text-zinc-300">Settings</span>
        </button>
      </div>
    </div>
  );
}
