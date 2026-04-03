import { useEffect, useRef, useState } from 'react';

export function useMetronome(bpm: number = 110, isPlaying: boolean = false) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const timerIDRef = useRef<number | null>(null);
  const nextNoteTimeRef = useRef<number>(0);
  const [beat, setBeat] = useState(0);

  useEffect(() => {
    if (!isPlaying) {
      if (timerIDRef.current) {
        window.clearTimeout(timerIDRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      setBeat(0);
      return;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const scheduleNote = (time: number) => {
      if (!audioContextRef.current) return;
      
      const osc = audioContextRef.current.createOscillator();
      const envelope = audioContextRef.current.createGain();

      osc.frequency.value = 800; // High pitch for CPR metronome
      envelope.gain.value = 1;
      envelope.gain.exponentialRampToValueAtTime(1, time + 0.001);
      envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.02);

      osc.connect(envelope);
      envelope.connect(audioContextRef.current.destination);

      osc.start(time);
      osc.stop(time + 0.03);
      
      setBeat(b => (b + 1) % 30); // 30 compressions cycle
    };

    const scheduler = () => {
      if (!audioContextRef.current) return;
      
      // while there are notes that will need to play before the next interval,
      // schedule them and advance the pointer.
      while (nextNoteTimeRef.current < audioContextRef.current.currentTime + 0.1) {
        scheduleNote(nextNoteTimeRef.current);
        // advance time by 1 beat
        nextNoteTimeRef.current += 60.0 / bpm;
      }
      timerIDRef.current = window.setTimeout(scheduler, 25.0);
    };

    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    
    nextNoteTimeRef.current = audioContextRef.current.currentTime + 0.05;
    scheduler();

    return () => {
      if (timerIDRef.current) {
        window.clearTimeout(timerIDRef.current);
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, [bpm, isPlaying]);

  return { beat };
}
