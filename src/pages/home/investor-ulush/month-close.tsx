import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useHasAction } from "@/constants/useUser"
import { usePost } from "@/hooks/usePost"
import { useMonthLabel } from "@/pages/home/investor-hisob/view"
import { onApiError } from "@/pages/home/kontragent/api"
import { useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"
import { Lock, LockOpen } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { INVESTOR_CLOSE, ShareMonth } from "./api"

export const MonthClose = ({ row }: { row: ShareMonth }) => {
    const { t } = useTranslation()
    const label = useMonthLabel()
    const qc = useQueryClient()
    const editable = useHasAction("investor_control")
    const [open, setOpen] = useState(false)
    const { mutate: post, isPending } = usePost({
        onSettled: () => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith("kontragent/") }),
        onError: onApiError(t("messages.error")),
        onSuccess: () => setOpen(false),
    })
    const closing = !row.closed
    const send = () => post(INVESTOR_CLOSE, { month: row.month, closed: closing })

    return (
        <div className="flex items-center gap-2">
            {row.closed && (
                <Badge variant="secondary" className="gap-1 font-normal">
                    <Lock className="h-3.5 w-3.5" />
                    {t("investor_shares.closed", { defaultValue: "Oy yopilgan" })}
                    {row.closed_at && ` · ${format(new Date(row.closed_at), "dd.MM.yyyy")}`}
                    {row.closed_by && ` · ${row.closed_by}`}
                </Badge>
            )}
            {editable && (row.closed || row.finished) && (
                <Button size="sm" variant={closing ? "default" : "outline"} onClick={() => setOpen(true)}>
                    {closing ? <Lock className="mr-1 h-4 w-4" /> : <LockOpen className="mr-1 h-4 w-4" />}
                    {closing ? t("investor_shares.close_month", { defaultValue: "Oyni yopish" }) : t("investor_shares.reopen_month", { defaultValue: "Qayta ochish" })}
                </Button>
            )}
            <AlertDialog open={open} onOpenChange={setOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {closing
                                ? t("investor_shares.close_title", { defaultValue: "{{month}} oyini yopasizmi?", month: label(row.month) })
                                : t("investor_shares.reopen_title", { defaultValue: "{{month}} oyini qayta ochasizmi?", month: label(row.month) })}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {closing
                                ? t("investor_shares.close_text", {
                                      defaultValue:
                                          "Oyning sof foydasi, ijara, ofis 10% va har bir investor ulushi shu holatida muzlatiladi. Shu oyga tegishli reys, kassa, yoqilg'i, kontragent, ofis fondi yozuvlari va investor ro'yxatini hech qayerdan o'zgartirib yoki o'chirib bo'lmaydi.",
                                  })
                                : t("investor_shares.reopen_text", {
                                      defaultValue: "Muzlatilgan raqamlar bekor bo'ladi, oy yana joriy ma'lumotlardan hisoblanadi va o'zgartirish mumkin bo'ladi.",
                                  })}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isPending}
                            onClick={(e) => {
                                e.preventDefault()
                                send()
                            }}
                        >
                            {closing ? t("investor_shares.close_month", { defaultValue: "Oyni yopish" }) : t("investor_shares.reopen_month", { defaultValue: "Qayta ochish" })}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
