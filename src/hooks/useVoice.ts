import { useEffect, useState, useCallback, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Global flag to track if Gemini TTS is unavailable (rate limit, 500, etc.) so we don't keep hitting it
let isGeminiUnavailable = false;

export function useVoice(textToSpeak: string | null, language: string = 'en', loop: boolean = false) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');

  const cancelTTS = useRef<(() => void) | null>(null);
  const loopTimeout = useRef<number | null>(null);

  // TTS
  useEffect(() => {
    if (!textToSpeak) return;

    let isCancelled = false;

    const fallbackSpeak = () => {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      // Set language
      switch (language) {
        case 'hi': utterance.lang = 'hi-IN'; break;
        case 'ru': utterance.lang = 'ru-RU'; break;
        case 'ky': utterance.lang = 'ky-KG'; break; // Might fallback to Russian
        default: utterance.lang = 'en-US'; break;
      }

      utterance.rate = 0.9; // Slightly slower for clarity
      utterance.pitch = 1.0;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (loop && !isCancelled) {
          loopTimeout.current = window.setTimeout(fallbackSpeak, 2000);
        }
      };
      utterance.onerror = () => setIsSpeaking(false);

      synth.speak(utterance);
      cancelTTS.current = () => synth.cancel();
    };

    const speakGemini = async () => {
      if (isCancelled) return;
      
      if (isGeminiUnavailable) {
        fallbackSpeak();
        return;
      }

      if (cancelTTS.current) {
        cancelTTS.current();
        cancelTTS.current = null;
      }
      if (loopTimeout.current) {
        clearTimeout(loopTimeout.current);
        loopTimeout.current = null;
      }

      try {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash-preview-tts",
          contents: [{ parts: [{ text: `Speak in a calm, reassuring, clear, and slow tone for an emergency situation: ${textToSpeak}` }] }],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
          },
        });

        if (isCancelled) return;

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
          const binary = atob(base64Audio);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          
          const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
          const audioBuffer = audioContext.createBuffer(1, bytes.length / 2, 24000);
          const channelData = audioBuffer.getChannelData(0);
          
          const dataView = new DataView(bytes.buffer);
          for (let i = 0; i < bytes.length / 2; i++) {
            channelData[i] = dataView.getInt16(i * 2, true) / 32768.0;
          }
          
          const source = audioContext.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(audioContext.destination);
          
          source.onended = () => {
            if (isCancelled) return;
            setIsSpeaking(false);
            if (loop) {
              loopTimeout.current = window.setTimeout(speakGemini, 2000);
            }
          };
          
          cancelTTS.current = () => {
            source.stop();
            audioContext.close();
          };

          setIsSpeaking(true);
          source.start();
        } else {
          fallbackSpeak();
        }
      } catch (e: any) {
        const isRateLimited = e?.status === 429 || e?.error?.code === 429 || e?.status === 'RESOURCE_EXHAUSTED' || e?.message?.includes('429') || e?.message?.includes('RESOURCE_EXHAUSTED');
        const isInternalError = e?.status === 500 || e?.error?.code === 500 || e?.status === 'INTERNAL' || e?.message?.includes('500') || e?.message?.includes('INTERNAL');
        
        if (isRateLimited || isInternalError) {
          console.warn(`Gemini TTS unavailable (${isRateLimited ? 'rate limited' : 'internal error'}). Falling back to native device TTS for the remainder of the session.`);
          isGeminiUnavailable = true;
        } else {
          console.error("Gemini TTS Error", e);
        }
        
        if (!isCancelled) fallbackSpeak();
      }
    };

    speakGemini();

    return () => {
      isCancelled = true;
      if (cancelTTS.current) {
        cancelTTS.current();
        cancelTTS.current = null;
      }
      if (loopTimeout.current) {
        clearTimeout(loopTimeout.current);
        loopTimeout.current = null;
      }
    };
  }, [textToSpeak, language, loop]);

  // STT (Basic implementation using Web Speech API)
  const startListening = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    
    switch (language) {
      case 'hi': recognition.lang = 'hi-IN'; break;
      case 'ru': recognition.lang = 'ru-RU'; break;
      case 'ky': recognition.lang = 'ky-KG'; break;
      default: recognition.lang = 'en-US'; break;
    }

    recognition.onstart = () => setIsListening(true);
    
    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const result = event.results[current][0].transcript;
      setTranscript(result.toLowerCase());
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
    }
  }, [language]);

  const stopListening = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    setIsListening(false);
  }, []);

  return { isSpeaking, isListening, transcript, startListening, stopListening, setTranscript };
}
