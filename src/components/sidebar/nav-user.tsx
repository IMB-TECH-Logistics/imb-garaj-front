"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    useSidebar,
} from "@/components/ui/sidebar"
import { LOGOUT, PROFILE } from "@/constants/api-endpoints"
import axiosInstance, { getRefreshToken } from "@/services/axios-instance"
import { useGet } from "@/hooks/useGet"
import { cn } from "@/lib/utils"
import { useNavigate } from "@tanstack/react-router"
import { EllipsisVertical, Globe, LogOut } from "lucide-react"
import { useTranslation } from "react-i18next"
import type { User } from '@/types/others'

const LANGS = [
    { code: "uz", label: "O'zbek", flag: "🇺🇿" },
    { code: "uz-Cyrl", label: "Ўзбек", flag: "🇺🇿" },
    { code: "ru", label: "Русский", flag: "🇷🇺" },
    { code: "en", label: "English", flag: "🇬🇧" },
    { code: "ja", label: "日本語", flag: "🇯🇵" },
]

export function NavUser() {
    const navigate = useNavigate()
    const { data: user } = useGet<User>(PROFILE)
    const { isMobile } = useSidebar()
    const { t, i18n } = useTranslation()

    const fullName =
        [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
        user?.username ||
        (user ? t("ui.nav_user.super_admin") : t("messages.loading"))

    const logOut = async () => {
        try {
            await axiosInstance.post(`/${LOGOUT}/`, {
                refresh: getRefreshToken(),
            })
        } catch {
            // token yaroqsiz bo'lsa ham chiqaveramiz
        }
        localStorage.clear()
        navigate({ to: "/auth" })
    }

    const lng = i18n.resolvedLanguage ?? i18n.language
    const langCode = LANGS.some((l) => l.code === lng) ? lng : lng.split("-")[0]
    const currentLang = LANGS.find((l) => l.code === langCode) ?? LANGS[0]!

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
                        >
                            <Avatar
                                className={cn(
                                    "h-8 w-8 rounded-lg bg-primary/10",
                                    isMobile && "h-10 w-10",
                                )}
                            >
                                <AvatarImage
                                    src={undefined}
                                    alt={fullName}
                                />
                                <AvatarFallback className="rounded-lg uppercase">
                                    {fullName.slice(0, 2) || "SA"}
                                </AvatarFallback>
                            </Avatar>
                            {!isMobile && (
                                <>
                                    <div className="lg:grid hidden flex-1 text-left text-sm leading-tight">
                                        <span className="truncate font-medium">
                                            {fullName}
                                        </span>
                                        <span className="text-muted-foreground truncate text-xs">
                                            {user?.role_name}
                                        </span>
                                    </div>
                                    <EllipsisVertical className="ml-auto size-4" />
                                </>
                            )}
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                        side={isMobile ? "bottom" : "right"}
                        align="end"
                        sideOffset={4}
                    >
                        <DropdownMenuLabel className="p-0 font-normal">
                            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                <Avatar className="h-8 w-8 rounded-lg">
                                    <AvatarImage
                                        src={undefined}
                                        alt={fullName}
                                    />
                                    <AvatarFallback className="rounded-lg uppercase">
                                        {fullName.slice(0, 2)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">
                                        {fullName}
                                    </span>
                                    <span className="text-muted-foreground truncate text-xs">
                                        {user?.role_name}
                                    </span>
                                </div>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuSub>
                            <DropdownMenuSubTrigger className="gap-2">
                                <Globe size={16} />
                                <span>{currentLang.flag} {currentLang.label}</span>
                            </DropdownMenuSubTrigger>
                            <DropdownMenuSubContent className="min-w-40">
                                {LANGS.map((lang) => (
                                    <DropdownMenuItem
                                        key={lang.code}
                                        onClick={() => i18n.changeLanguage(lang.code)}
                                        className={langCode === lang.code ? "bg-accent" : ""}
                                    >
                                        <span className="mr-2">{lang.flag}</span>
                                        {lang.label}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuSubContent>
                        </DropdownMenuSub>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onClick={logOut}
                            className="text-destructive"
                        >
                            <LogOut size={16} />
                            <span className="ml-2">{t("actions.logout")}</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    )
}
