/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useAppStore } from './store';
import Home from './screens/Home';
import EmergencyFlow from './screens/EmergencyFlow';
import LearnFirstAid from './screens/LearnFirstAid';

export default function App() {
  const isEmergencyActive = useAppStore((state) => state.isEmergencyActive);
  const isLearnActive = useAppStore((state) => state.isLearnActive);
  const toggleLearnMode = useAppStore((state) => state.toggleLearnMode);

  return (
    <div className="min-h-screen bg-zinc-900 flex items-center justify-center font-sans antialiased selection:bg-red-500 selection:text-white">
      <div className="w-full max-w-md h-[100dvh] sm:h-[850px] sm:rounded-[3rem] sm:border-8 border-zinc-800 overflow-hidden relative bg-black shadow-2xl">
        {isEmergencyActive ? (
          <EmergencyFlow />
        ) : isLearnActive ? (
          <LearnFirstAid onBack={() => toggleLearnMode(false)} />
        ) : (
          <Home />
        )}
      </div>
    </div>
  );
}
