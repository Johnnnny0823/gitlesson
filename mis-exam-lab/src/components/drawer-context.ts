import { createContext, useContext } from 'react'
export interface DrawerApi { open: (key: string) => void; close: () => void; current: string | null; locked: boolean }
export const DrawerContext = createContext<DrawerApi>({ open: () => {}, close: () => {}, current: null, locked: false })
export const useDrawer = () => useContext(DrawerContext)
