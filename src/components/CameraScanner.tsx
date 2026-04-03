import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Camera, X, Loader2, AlertCircle, CheckCircle2, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface CameraScannerProps {
  onClose: () => void;
  onAnalysisComplete: (analysis: string) => void;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({ onClose, onAnalysisComplete }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'complete'>('idle');

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' },
        audio: false 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Could not access camera. Please check permissions.');
    }
  };

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const captureAndAnalyze = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    setIsAnalyzing(true);
    setStatus('scanning');
    
    try {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');
      
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64Image = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: "Analyze this emergency patient image. Identify: 1. Consciousness level (eyes open/closed, movement). 2. Respiratory status (chest movement, gasping). 3. Skin color (pallor, blue tint). 4. Visible severe bleeding. Provide a concise medical assessment for immediate first aid." },
              { inlineData: { data: base64Image, mimeType: "image/jpeg" } }
            ]
          }
        ]
      });

      const analysis = response.text || "Analysis failed. Please check the patient manually.";
      setStatus('complete');
      onAnalysisComplete(analysis);
    } catch (err) {
      console.error('Analysis error:', err);
      setError('AI analysis failed. Please follow manual instructions.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Header */}
      <div className="p-4 flex items-center justify-between bg-zinc-900/80 backdrop-blur-md border-b border-white/10">
        <div className="flex items-center space-x-2">
          <Activity className="text-blue-500 animate-pulse" size={24} />
          <h2 className="text-lg font-bold text-white uppercase tracking-wider">AI Vitals Scan</h2>
        </div>
        <button onClick={onClose} className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white">
          <X size={24} />
        </button>
      </div>

      {/* Camera Viewport */}
      <div className="flex-1 relative bg-zinc-950 flex items-center justify-center overflow-hidden">
        {error ? (
          <div className="p-8 text-center space-y-4">
            <AlertCircle className="mx-auto text-red-500" size={64} />
            <p className="text-white font-medium">{error}</p>
            <button 
              onClick={startCamera}
              className="px-6 py-3 bg-blue-600 rounded-full font-bold text-white"
            >
              Retry Camera
            </button>
          </div>
        ) : (
          <>
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              className="w-full h-full object-cover"
            />
            
            {/* Scanning Overlay */}
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute inset-10 border-2 border-blue-500/50 rounded-3xl">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-xl" />
              </div>
              
              {status === 'scanning' && (
                <motion.div 
                  initial={{ top: '10%' }}
                  animate={{ top: '90%' }}
                  transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                  className="absolute left-10 right-10 h-1 bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.8)]"
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Controls */}
      <div className="p-8 bg-zinc-900 border-t border-white/10 flex flex-col items-center space-y-4">
        <AnimatePresence mode="wait">
          {status === 'idle' && (
            <motion.button
              key="start"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              onClick={captureAndAnalyze}
              className="w-full max-w-xs py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-xl flex items-center justify-center space-x-3 shadow-xl shadow-blue-900/40"
            >
              <Camera size={28} />
              <span>START AI SCAN</span>
            </motion.button>
          )}

          {status === 'scanning' && (
            <motion.div
              key="scanning"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center space-y-2"
            >
              <Loader2 className="text-blue-500 animate-spin" size={48} />
              <p className="text-blue-400 font-bold uppercase tracking-widest animate-pulse">Analyzing Vitals...</p>
            </motion.div>
          )}

          {status === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center space-y-4"
            >
              <div className="flex items-center space-x-2 text-green-500">
                <CheckCircle2 size={32} />
                <span className="text-xl font-bold">Analysis Complete</span>
              </div>
              <button 
                onClick={captureAndAnalyze}
                className="text-zinc-400 font-medium hover:text-white underline"
              >
                Scan Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        
        <p className="text-zinc-500 text-[10px] text-center uppercase tracking-widest">
          AI analysis is for guidance only. Always prioritize immediate life-saving actions.
        </p>
      </div>

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};
