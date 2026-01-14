import { create } from "zustand";

interface UIState {
  isNavHidden: boolean;
  isNavScrolled: boolean;
  setNavHidden: (hidden: boolean) => void;
  setNavScrolled: (scrolled: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isNavHidden: false,
  isNavScrolled: false,
  setNavHidden: (hidden) => set({ isNavHidden: hidden }),
  setNavScrolled: (scrolled) => set({ isNavScrolled: scrolled }),
}));
