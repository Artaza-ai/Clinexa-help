import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAppStore } from '../store';
import decisionTree from '../decisionTree.json';
import { useVoice } from '../hooks/useVoice';
import { useMetronome } from '../hooks/useMetronome';
import { Phone, MapPin, Users, ArrowLeft, Mic, MicOff, HeartPulse, ShieldAlert, Activity, AlertTriangle, Info, Youtube, Camera } from 'lucide-react';
import { Modal } from '../components/Modal';
import { CameraScanner } from '../components/CameraScanner';

export default function EmergencyFlow() {
  const { currentNode, answerQuestion, goBack, endEmergency, language, isDemoMode } = useAppStore();
  const node = currentNode ? (decisionTree as any)[currentNode] : null;

  const [textToSpeak, setTextToSpeak] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [modalContent, setModalContent] = useState({ title: '', message: '' });

  const isAction = node?.type === 'action';
  const { isSpeaking, isListening, transcript, startListening, stopListening, setTranscript } = useVoice(textToSpeak, language, isAction);
  const { beat } = useMetronome(110, node?.metronome === true);

  useEffect(() => {
    if (node) {
      if (node.type === 'action') {
        setTextToSpeak(node.audio);
      } else {
        setTextToSpeak(node.question);
      }
    }
  }, [currentNode, node]);

  // Handle voice commands
  useEffect(() => {
    if (transcript) {
      const lower = transcript.toLowerCase();
      if (lower.includes('yes') || lower.includes('yeah') || lower.includes('yep')) {
        answerQuestion('yes');
        setTranscript('');
      } else if (lower.includes('no') || lower.includes('nope')) {
        answerQuestion('no');
        setTranscript('');
      }
    }
  }, [transcript, answerQuestion, setTranscript]);

  if (!node) return null;

  const handleCall911 = async () => {
    if (isDemoMode) {
      setModalContent({ title: 'Demo: Emergency Services', message: 'In a real emergency, this would call 911. (Demo Mode)' });
      setIsModalOpen(true);
      return;
    }
    try {
      await fetch('/api/emergency/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'call_911', location: { lat: 0, lng: 0 } })
      });
      setModalContent({ title: 'Emergency Services', message: 'Calling 911...' });
      setIsModalOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleShareGPS = () => {
    if (isDemoMode) {
      setModalContent({ title: 'Demo: GPS Shared', message: 'In a real emergency, your coordinates would be sent to dispatch. (Demo Mode)' });
      setIsModalOpen(true);
      return;
    }
    if (!navigator.geolocation) {
      setModalContent({ title: 'Error', message: 'Geolocation is not supported by your browser.' });
      setIsModalOpen(true);
      return;
    }

    setModalContent({ title: 'Locating...', message: 'Getting your current position...' });
    setIsModalOpen(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          // Simulated API call to share GPS
          await fetch('/api/emergency/share-gps', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lat: latitude, lng: longitude })
          });
          setModalContent({ 
            title: 'GPS Shared', 
            message: `Your location (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) has been shared with emergency services.` 
          });
        } catch (e) {
          // Fallback if API doesn't exist yet
          setModalContent({ 
            title: 'GPS Shared (Simulated)', 
            message: `Your location (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) would be shared with emergency services.` 
          });
        }
      },
      (error) => {
        let errorMessage = 'Unable to retrieve your location.';
        if (error.code === error.PERMISSION_DENIED) {
          errorMessage = 'Location permission denied. Please enable it in your browser settings.';
        }
        setModalContent({ title: 'Location Error', message: errorMessage });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleNotify = async () => {
    if (isDemoMode) {
      setModalContent({ title: 'Demo: Contacts Notified', message: 'In a real emergency, your emergency contacts would be alerted. (Demo Mode)' });
      setIsModalOpen(true);
      return;
    }
    try {
      await fetch('/api/alert/send', { method: 'POST' });
      setModalContent({ title: 'Contacts Notified', message: 'Your emergency contacts have been alerted.' });
      setIsModalOpen(true);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAnalysisComplete = (analysis: string) => {
    setIsScannerOpen(false);
    setModalContent({ 
      title: isDemoMode ? 'Demo: AI Patient Analysis' : 'AI Patient Analysis', 
      message: analysis + (isDemoMode ? ' (Demo Mode)' : '')
    });
    setIsModalOpen(true);
    // Optionally speak the analysis
    setTextToSpeak("Analysis complete. " + analysis);
  };

  const renderIcon = () => {
    if (!isAction) return null;
    switch (currentNode) {
      case 'action_cpr': return <HeartPulse size={80} className="text-white/80 animate-pulse" />;
      case 'action_choking': return <ShieldAlert size={80} className="text-white/80" />;
      case 'action_bleeding': return <Activity size={80} className="text-white/80" />;
      case 'action_seizure': return <AlertTriangle size={80} className="text-white/80" />;
      default: return <Info size={80} className="text-white/80" />;
    }
  };

  return (
    <div className={`flex flex-col h-full ${isAction ? node.color || 'bg-red-600' : 'bg-zinc-950'} text-white transition-colors duration-500`}>
      {isDemoMode && (
        <div className="bg-blue-600 text-white text-[10px] font-black py-1 text-center uppercase tracking-widest z-50">
          Demo Mode Active - Training Simulation
        </div>
      )}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={modalContent.title} 
        message={modalContent.message} 
      />
      {isScannerOpen && (
        <CameraScanner 
          onClose={() => setIsScannerOpen(false)} 
          onAnalysisComplete={handleAnalysisComplete} 
        />
      )}
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black/20 backdrop-blur-md sticky top-0 z-10">
        <button onClick={goBack} className="p-2 rounded-full bg-white/10 active:bg-white/20">
          <ArrowLeft size={24} />
        </button>
        <div className="flex items-center space-x-2">
          <div className={`w-3 h-3 rounded-full ${isSpeaking ? 'bg-green-500 animate-pulse' : 'bg-zinc-500'}`} />
          <span className="text-sm font-medium uppercase tracking-widest opacity-80">
            {isAction ? 'Action Mode' : 'AI Assistant'}
          </span>
        </div>
        <button onClick={endEmergency} className="px-4 py-2 rounded-full bg-white/10 active:bg-white/20 text-sm font-bold">
          END
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentNode}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="w-full max-w-md flex flex-col items-center text-center space-y-8"
          >
            {isAction ? (
              <>
                {node.video ? (
                  <div className="relative w-full max-w-xs rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 bg-black mb-2">
                    <video
                      key={node.video}
                      src={node.video}
                      autoPlay
                      loop
                      muted
                      playsInline
                      crossOrigin="anonymous"
                      className="w-full h-40 object-cover opacity-90"
                    />
                    <div className="absolute top-2 right-2 bg-black/60 text-white/90 text-[10px] py-1 px-2 rounded-full backdrop-blur-md uppercase font-bold tracking-wider">
                      Demo Video
                    </div>
                  </div>
                ) : (
                  <div className="mb-4">
                    {renderIcon()}
                  </div>
                )}
                <h1 className="text-3xl font-black uppercase tracking-tight leading-none">
                  {node.title}
                </h1>
                
                {node.metronome && (
                  <div className="relative w-32 h-32 flex items-center justify-center my-2">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 60/110, ease: "easeInOut" }}
                      className="absolute inset-0 bg-white/20 rounded-full"
                    />
                    <div className="text-5xl font-black z-10">{beat + 1}</div>
                  </div>
                )}

                <p className="text-xl font-medium leading-relaxed px-4">
                  {node.instruction}
                </p>

                {node.youtubeLink && (
                  <a 
                    href={node.youtubeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 flex items-center space-x-2 bg-white/20 hover:bg-white/30 text-white px-6 py-3 rounded-full font-bold shadow-lg transition-transform active:scale-95 border border-white/30"
                  >
                    <Youtube size={24} className="text-red-500" />
                    <span>Watch YouTube Tutorial</span>
                  </a>
                )}
              </>
            ) : (
              <>
                <div className="w-24 h-24 rounded-full bg-zinc-800 flex items-center justify-center mb-4 relative">
                  {isListening ? (
                    <Mic className="text-blue-400 animate-pulse" size={40} />
                  ) : (
                    <MicOff className="text-zinc-500" size={40} />
                  )}
                  {isSpeaking && (
                    <motion.div 
                      className="absolute inset-0 border-4 border-blue-500 rounded-full"
                      animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    />
                  )}
                </div>
                
                <h2 className="text-3xl font-bold leading-tight">
                  {node.question}
                </h2>
                
                <div className="flex w-full space-x-4 mt-8">
                  <button 
                    onClick={() => answerQuestion('yes')}
                    className="flex-1 py-6 rounded-3xl bg-green-600 active:bg-green-700 text-2xl font-black shadow-lg shadow-green-900/50 transition-transform active:scale-95"
                  >
                    YES
                  </button>
                  <button 
                    onClick={() => answerQuestion('no')}
                    className="flex-1 py-6 rounded-3xl bg-red-600 active:bg-red-700 text-2xl font-black shadow-lg shadow-red-900/50 transition-transform active:scale-95"
                  >
                    NO
                  </button>
                </div>
                
                <button 
                  onClick={isListening ? stopListening : startListening}
                  className="mt-6 text-zinc-400 text-sm flex items-center space-x-2"
                >
                  {isListening ? 'Stop listening' : 'Tap to speak'}
                </button>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Actions */}
      <div className="p-6 bg-black/40 backdrop-blur-lg pb-safe">
        <div className="grid grid-cols-4 gap-2">
          <button onClick={handleCall911} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white/10 active:bg-white/20">
            <Phone size={24} className="text-red-400 mb-1" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Call 911</span>
          </button>
          <button onClick={handleShareGPS} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white/10 active:bg-white/20">
            <MapPin size={24} className="text-blue-400 mb-1" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Share GPS</span>
          </button>
          <button onClick={handleNotify} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-white/10 active:bg-white/20">
            <Users size={24} className="text-green-400 mb-1" />
            <span className="text-[10px] font-bold uppercase tracking-wider">Notify</span>
          </button>
          <button onClick={() => setIsScannerOpen(true)} className="flex flex-col items-center justify-center p-3 rounded-2xl bg-blue-600/30 active:bg-blue-600/50 border border-blue-500/30">
            <Camera size={24} className="text-blue-400 mb-1" />
            <span className="text-[10px] font-bold uppercase tracking-wider">AI Scan</span>
          </button>
        </div>
        <p className="text-center text-[10px] text-white/50 mt-4 uppercase tracking-widest">
          Disclaimer: This app provides guidance, not medical diagnosis.
        </p>
      </div>
    </div>
  );
}
