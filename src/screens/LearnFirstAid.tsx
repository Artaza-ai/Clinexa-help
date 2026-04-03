import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Play, Youtube, HeartPulse, ShieldAlert, Activity, AlertTriangle, Info } from 'lucide-react';
import decisionTree from '../decisionTree.json';

interface DemoVideo {
  id: string;
  title: string;
  description: string;
  video: string;
  youtube: string;
  icon: any;
  color: string;
}

const demoVideos: DemoVideo[] = [
  {
    id: 'cpr',
    title: 'CPR (Adult)',
    description: 'Chest compressions for cardiac arrest.',
    video: (decisionTree as any).action_cpr.video,
    youtube: (decisionTree as any).action_cpr.youtubeLink,
    icon: HeartPulse,
    color: 'bg-red-600'
  },
  {
    id: 'choking',
    title: 'Heimlich Maneuver',
    description: 'Abdominal thrusts for choking victims.',
    video: (decisionTree as any).action_choking.video,
    youtube: (decisionTree as any).action_choking.youtubeLink,
    icon: ShieldAlert,
    color: 'bg-orange-600'
  },
  {
    id: 'bleeding',
    title: 'Bleeding Control',
    description: 'Applying pressure to severe wounds.',
    video: (decisionTree as any).action_bleeding.video,
    youtube: (decisionTree as any).action_bleeding.youtubeLink,
    icon: Activity,
    color: 'bg-red-600'
  },
  {
    id: 'seizure',
    title: 'Seizure Safety',
    description: 'Protecting someone during a seizure.',
    video: (decisionTree as any).action_seizure.video,
    youtube: (decisionTree as any).action_seizure.youtubeLink,
    icon: AlertTriangle,
    color: 'bg-blue-600'
  },
  {
    id: 'recovery',
    title: 'Recovery Position',
    description: 'Keeping the airway clear for unconscious victims.',
    video: (decisionTree as any).action_recovery_position.video,
    youtube: (decisionTree as any).action_recovery_position.youtubeLink,
    icon: Info,
    color: 'bg-green-600'
  }
];

export default function LearnFirstAid({ onBack }: { onBack: () => void }) {
  const [selectedVideo, setSelectedVideo] = useState<DemoVideo | null>(null);

  return (
    <div className="flex flex-col h-full bg-zinc-950 text-white">
      {/* Header */}
      <div className="p-4 flex items-center space-x-4 bg-zinc-900 border-b border-white/10">
        <button onClick={onBack} className="p-2 rounded-full bg-white/5 active:bg-white/10">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-xl font-bold uppercase tracking-wider">Learn First Aid</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <p className="text-zinc-400 text-sm leading-relaxed">
          Watch these short demonstrations to prepare yourself for real-world emergency management.
        </p>

        <div className="grid grid-cols-1 gap-4">
          {demoVideos.map((item) => (
            <motion.button
              key={item.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => setSelectedVideo(item)}
              className="flex items-center p-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-left space-x-4"
            >
              <div className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center shadow-lg`}>
                <item.icon size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg">{item.title}</h3>
                <p className="text-xs text-zinc-500 line-clamp-1">{item.description}</p>
              </div>
              <Play size={20} className="text-zinc-600" />
            </motion.button>
          ))}
        </div>
      </div>

      {/* Video Modal Overlay */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex flex-col"
          >
            <div className="p-4 flex items-center justify-between bg-zinc-900/80 backdrop-blur-md">
              <h2 className="font-bold uppercase tracking-widest">{selectedVideo.title}</h2>
              <button 
                onClick={() => setSelectedVideo(null)}
                className="p-2 rounded-full bg-white/10"
              >
                <ArrowLeft size={24} />
              </button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-8">
              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-zinc-900 shadow-2xl border border-white/10">
                <video 
                  src={selectedVideo.video} 
                  autoPlay 
                  controls 
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="text-center space-y-4">
                <p className="text-zinc-300 leading-relaxed">
                  {selectedVideo.description}
                </p>
                <a 
                  href={selectedVideo.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-full font-bold shadow-lg transition-transform active:scale-95"
                >
                  <Youtube size={24} />
                  <span>Watch Full Tutorial</span>
                </a>
              </div>
            </div>
            
            <div className="p-8 mt-auto">
              <button 
                onClick={() => setSelectedVideo(null)}
                className="w-full py-4 bg-zinc-800 rounded-2xl font-bold text-zinc-300"
              >
                Close Demo
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
