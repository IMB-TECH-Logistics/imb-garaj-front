import { Button } from "@/components/ui/button"
import { SETTINGS_PETROL_STATIONS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import { useModal } from "@/hooks/useModal"
import { formatMoney } from "@/lib/format-money"
import { cn } from "@/lib/utils"
import axiosInstance from "@/services/axios-instance"
import { useQueryClient } from "@tanstack/react-query"
import { FileSpreadsheet } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { newIdempotencyKey, withIdempotencyKey } from "@/lib/idempotency"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useKontragents } from "@/pages/home/kontragent/api"
import { useIncomeTypeOptions } from "./income-modal"
import { PREVIEW_URL, CONFIRM_URL, Preview, Choice, StationOption, errorText } from "./import-types"

import { ImportLineRow } from "./import-line-row"
import type { ListResponse } from '@/types/others'

export const BANK_IMPORT_MODAL = "bank-import"
const BankImportModal = ({ refetchKeys }: { refetchKeys: string[] }) => {
    const { t } = useTranslation()
    const queryClient = useQueryClient()
    const { closeModal, isOpen } = useModal(BANK_IMPORT_MODAL)
    const [file, setFile] = useState<File | null>(null)
    const [preview, setPreview] = useState<Preview | null>(null)
    const [choices, setChoices] = useState<Record<string, Choice>>({})
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)

    const { data: stations } = useGet<ListResponse<StationOption>>(SETTINGS_PETROL_STATIONS, {
        params: { is_cash: false, page_size: 10000 },
        enabled: isOpen,
    })
    const stationOptions = stations?.results ?? []
    const { data: kontragents } = useKontragents(undefined, isOpen)
    const incomeTypeOptions = useIncomeTypeOptions()

    useEffect(() => {
        if (!isOpen) {
            setFile(null)
            setPreview(null)
            setChoices({})
        }
    }, [isOpen])

    const actionOptions = useMemo(
        () => [
            { value: "station_top_up", label: t("bank_page.import.action_top_up") },
            { value: "kontragent_out", label: t("bank_page.expense_type_kontragent") },
            { value: "bank_fee", label: t("bank_page.import.action_fee") },
            { value: "to_kassa", label: t("bank_page.expense_type_kassa") },
            { value: "expense", label: t("bank_page.import.action_expense") },
            { value: "income", label: t("bank_page.import.action_income") },
            { value: "approve_request", label: t("bank_page.import.action_approve_request") },
            { value: "skip", label: t("bank_page.import.action_skip") },
        ],
        [t],
    )

    const loadPreview = async (picked: File) => {
        setFile(picked)
        setLoading(true)
        try {
            const form = new FormData()
            form.append("file", picked)
            const { data } = await axiosInstance.post<Preview>(PREVIEW_URL, form)
            setPreview(data)
            const next: Record<string, Choice> = {}
            data.lines.forEach((line) => {
                next[line.key] = {
                    action: line.action,
                    label: line.label,
                    petrol_station: line.petrol_station ?? null,
                    new_station_name: line.new_station_name ?? null,
                    fuel_type: line.fuel_type,
                    income_type: line.income_type,
                    kontragent: line.kontragent ?? null,
                    new_kontragent_name: line.new_kontragent_name ?? null,
                    new_kontragent_type: line.new_kontragent_type,
                    request: line.request ?? null,
                }
            })
            setChoices(next)
        } catch (e) {
            setPreview(null)
            toast.error(errorText(e))
        } finally {
            setLoading(false)
        }
    }

    const setChoice = (key: string, patch: Partial<Choice>) =>
        setChoices((prev) => ({ ...prev, [key]: { ...prev[key]!, ...patch } }))

    const lines = preview?.lines ?? []
    const fresh = lines.filter((l) => !l.duplicate)
    const toSave = fresh.filter((l) => choices[l.key]?.action !== "skip")

    const idemKey = useRef<{ sig: string; key: string } | null>(null)
    const submit = async () => {
        if (!file) return
        setSaving(true)
        try {
            const form = new FormData()
            form.append("file", file)
            form.append(
                "choices",
                JSON.stringify(toSave.map((l) => ({ key: l.key, ...choices[l.key] }))),
            )
            // bir yuborish = bitta kalit; fayl/tanlov o'zgarsa yangi kalit (aks holda server 422 beradi)
            const sig = `${file.name}:${file.size}:${form.get("choices")}`
            if (idemKey.current?.sig !== sig) idemKey.current = { sig, key: newIdempotencyKey() }
            const { data } = await axiosInstance.post(CONFIRM_URL, form, withIdempotencyKey({}, idemKey.current.key))
            idemKey.current = null
            const total = Object.values(data.created as Record<string, number>).reduce((a, b) => a + b, 0)
            toast.success(t("bank_page.import.saved", { count: total }))
            refetchKeys.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }))
            queryClient.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).includes("petrol-stations") })
            closeModal()
        } catch (e) {
            toast.error(errorText(e))
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="flex flex-col gap-4">
            <label
                className={cn(
                    "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-5 text-center",
                    "hover:border-primary hover:bg-primary/5",
                    file ? "border-solid border-primary/60" : "border-muted-foreground/30",
                )}
            >
                <input
                    type="file"
                    accept=".xlsx"
                    className="sr-only"
                    onChange={(e) => {
                        const picked = e.target.files?.[0]
                        e.target.value = ""
                        if (picked) loadPreview(picked)
                    }}
                />
                <FileSpreadsheet className={cn("h-8 w-8", file ? "text-primary" : "text-muted-foreground")} />
                <span className="font-medium">{file ? file.name : t("bank_page.import.pick_file")}</span>
                <span className="text-xs text-muted-foreground">{t("bank_page.import.hint")}</span>
            </label>

            {loading && <div className="text-sm text-muted-foreground">{t("bank_page.import.reading")}</div>}

            {preview && (
                <>
                    <div className="flex flex-wrap gap-4 text-sm">
                        <span>{t("bank_page.import.rows", { count: lines.length })}</span>
                        <span className="text-emerald-600">{t("bank_page.income")}: {formatMoney(Number(preview.totals.credit))}</span>
                        <span className="text-rose-600">{t("bank_page.expense")}: {formatMoney(Number(preview.totals.debit))}</span>
                        {lines.length !== fresh.length && (
                            <span className="text-muted-foreground">
                                {t("bank_page.import.duplicates", { count: lines.length - fresh.length })}
                            </span>
                        )}
                    </div>
                    <div className="max-h-[55vh] overflow-auto rounded-md border">
                        <table className="w-full text-sm">
                            <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                                <tr className="text-left">
                                    <th className="px-2 py-2">{t("bank_page.date")}</th>
                                    <th className="px-2 py-2">{t("bank_page.import.counterparty")}</th>
                                    <th className="px-2 py-2 text-right">{t("bank_page.amount")}</th>
                                    <th className="px-2 py-2">{t("bank_page.import.action")}</th>
                                    <th className="px-2 py-2">{t("bank_page.import.target")}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lines.map((line) => (
                                    <ImportLineRow
                                        key={line.key}
                                        line={line}
                                        choice={choices[line.key]}
                                        actionOptions={actionOptions}
                                        stationOptions={stationOptions}
                                        kontragents={kontragents ?? []}
                                        incomeTypeOptions={incomeTypeOptions}
                                        setChoice={setChoice}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                        <Button variant="outline" onClick={closeModal}>
                            {t("actions.cancel")}
                        </Button>
                        <Button onClick={submit} loading={saving} disabled={!toSave.length}>
                            {t("bank_page.import.save", { count: toSave.length })}
                        </Button>
                    </div>
                </>
            )}
        </div>
    )
}

export default BankImportModal
