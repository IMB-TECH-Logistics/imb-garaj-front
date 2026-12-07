import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useHasAction } from "@/constants/useUser"
import { useModal } from "@/hooks/useModal"
import { cn } from "@/lib/utils"
import { AddContragentForm } from "@/pages/home/kontragent/forms"
import { useKontragents } from "@/pages/home/kontragent/api"
import { useNavigate } from "@tanstack/react-router"
import { ChevronRight, Plus } from "lucide-react"
import { useTranslation } from "react-i18next"

const INVESTOR_CREATE = "investor-create"
const th = "px-3 py-2.5 text-left text-sm font-medium text-muted-foreground whitespace-nowrap"
const td = "px-3 py-2.5 text-left text-sm"

const InvestorListPage = () => {
    const { t } = useTranslation()
    const navigate = useNavigate()
    const editable = useHasAction("investor_control")
    const { openModal } = useModal(INVESTOR_CREATE)
    const { data: investors = [], isLoading } = useKontragents("investor")
    const open = (id: number) => navigate({ to: "/kontragentlar/$id", params: { id: String(id) } })

    return (
        <div className="flex min-w-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">{t("nav.investor_list", { defaultValue: "Investorlar" })}</h1>
                {editable && (
                    <Button size="sm" onClick={() => openModal()}>
                        <Plus className="mr-1 h-4 w-4" />
                        {t("investor_list.add", { defaultValue: "Investor qo'shish" })}
                    </Button>
                )}
            </div>
            <Card className="min-w-0">
                <CardContent className="overflow-x-auto p-0">
                    <table className="w-full min-w-[560px]">
                        <thead className="border-b bg-muted/50">
                            <tr>
                                <th className={cn(th, "w-12")}>№</th>
                                <th className={th}>{t("contragent.fields.name")}</th>
                                <th className={th}>{t("contragent.fields.phone")}</th>
                                <th className={th}>{t("contragent.fields.comment")}</th>
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {investors.map((i, n) => (
                                <tr key={i.id} className="cursor-pointer hover:bg-muted/50" onClick={() => open(i.id)}>
                                    <td className={cn(td, "text-muted-foreground")}>{n + 1}</td>
                                    <td className={cn(td, "font-medium")}>{i.name}</td>
                                    <td className={cn(td, "whitespace-nowrap text-muted-foreground")}>{i.phone || "—"}</td>
                                    <td className={cn(td, "text-muted-foreground")}>{i.comment || "—"}</td>
                                    <td className={td}>
                                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                    </td>
                                </tr>
                            ))}
                            {!isLoading && investors.length === 0 && (
                                <tr>
                                    <td className={cn(td, "py-8 text-center text-muted-foreground")} colSpan={5}>
                                        {t("investor_list.empty", { defaultValue: "Investorlar yo'q" })}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
            <Modal title={t("investor_list.add", { defaultValue: "Investor qo'shish" })} modalKey={INVESTOR_CREATE}>
                <AddContragentForm fixedType="investor" modalKey={INVESTOR_CREATE} onCreated={open} />
            </Modal>
        </div>
    )
}

export default InvestorListPage
