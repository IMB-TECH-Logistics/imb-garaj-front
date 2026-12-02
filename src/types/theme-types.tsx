export type ThemeColors = "Telegram" | "Green" | "Violet"
export interface ThemeColorStateParams {
    themeColor: ThemeColors
    setThemeColor: React.Dispatch<React.SetStateAction<ThemeColors>>
}
