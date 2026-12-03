import { create } from "zustand"

type GlobalStore = {
  dataMap: Record<string, unknown>
  setData: <T = any>(key: string, value: T) => void
  getData: <T = any>(key: string) => T | undefined
  clearKey: (key: string) => void
  clearAll: () => void
}

export const useGlobalStore = create<GlobalStore>((set, get) => ({
  dataMap: {},

  setData: (key, value) =>
    set((state) => ({
      dataMap: {
        ...state.dataMap,
        [key]: value,
      },
    })),

  getData: <T,>(key: string) => get().dataMap[key] as T | undefined,

  clearKey: (key) =>
    set((state) => {
      const { [key]: _, ...rest } = state.dataMap
      return { dataMap: rest }
    }),

  clearAll: () => set({ dataMap: {} }),
}))
