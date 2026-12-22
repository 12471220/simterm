import { createContext, useContext, useState } from "react"
import type { PropsWithChildren, Dispatch, SetStateAction } from "react"

type contextValue = {
    terminalDisplay: string[]
    setTerminalDisplay: Dispatch<SetStateAction<string[]>>
}
const terminalContext = createContext<contextValue|null>(null)

export function TerminalProvider(childs: PropsWithChildren) {
    const [dispaly, setDisplay] = useState<string []>([])

    return (
        <terminalContext.Provider
            value = {cv}
        >
            {childs.children}
        </terminalContext.Provider>
    )
}

export function useTerminal() {
    const context = useContext(terminalContext)
    if (!context) {
        throw new Error("useTerminal must be used within TerminalProvider")
    }
    return context
}