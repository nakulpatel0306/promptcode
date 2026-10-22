import { createContext, useContext } from 'react'

export const OpenSettings = createContext<() => void>(() => {})

export const useOpenSettings = () => useContext(OpenSettings)
