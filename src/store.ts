import { create } from 'zustand';
import decisionTree from './decisionTree.json';

type NodeId = keyof typeof decisionTree;

interface AppState {
  currentNode: NodeId | null;
  history: NodeId[];
  isEmergencyActive: boolean;
  isDemoMode: boolean;
  isLearnActive: boolean;
  language: 'en' | 'hi' | 'ru' | 'ky';
  startEmergency: () => void;
  toggleDemoMode: () => void;
  toggleLearnMode: (active: boolean) => void;
  answerQuestion: (answer: 'yes' | 'no') => void;
  goBack: () => void;
  endEmergency: () => void;
  setLanguage: (lang: 'en' | 'hi' | 'ru' | 'ky') => void;
}

export const useAppStore = create<AppState>((set) => ({
  currentNode: null,
  history: [],
  isEmergencyActive: false,
  isDemoMode: false,
  isLearnActive: false,
  language: 'en',
  
  startEmergency: () => set({ 
    isEmergencyActive: true, 
    currentNode: 'start', 
    history: [] 
  }),

  toggleDemoMode: () => set((state) => ({ isDemoMode: !state.isDemoMode })),
  toggleLearnMode: (active) => set({ isLearnActive: active }),
  
  answerQuestion: (answer) => set((state) => {
    if (!state.currentNode) return state;
    const node = decisionTree[state.currentNode as NodeId] as any;
    if (node.type === 'action') return state; // Can't answer if it's an action
    
    const nextNode = node[answer];
    if (nextNode) {
      return {
        currentNode: nextNode,
        history: [...state.history, state.currentNode]
      };
    }
    return state;
  }),
  
  goBack: () => set((state) => {
    if (state.history.length === 0) return state;
    const previousNode = state.history[state.history.length - 1];
    return {
      currentNode: previousNode,
      history: state.history.slice(0, -1)
    };
  }),
  
  endEmergency: () => set({ 
    isEmergencyActive: false, 
    currentNode: null, 
    history: [] 
  }),
  
  setLanguage: (lang) => set({ language: lang })
}));
