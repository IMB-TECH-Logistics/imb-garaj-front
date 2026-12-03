import Modal from "@/components/custom/modal"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { MANAGERS_ORDERS } from "@/constants/api-endpoints"
import { useModal } from "@/hooks/useModal"
import { usePost } from "@/hooks/usePost"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { LOGISTICS_IMPORT_MODAL_KEY, errorText, useRefreshTrip } from "./reys-tools-shared"

export type ImportResult = { created: boolean; other_vehicle?: boolean | undefined; order: number; trip: number | null; vehicle: string | null; route: string; date: string | null }

export function LogisticsImportModal({ tripId }: { tripId?: string | undefined }) {
    const { t } = useTranslation()
    const refresh = useRefreshTrip()
    const { closeModal } = useModal(LOGISTICS_IMPORT_MODAL_KEY)
    const { mutate, isPending } = usePost<unknown, ImportResult>({})
    const [code, setCode] = useState("")
    const [result, setResult] = useState<ImportResult | null>(null)
    const [error, setError] = useState<string | null>(null)
    // Reys garajda arxivlangan bo'lsa: kim/qachon o'chirgani va «Arxivdan chiqarish» tugmasi
    const [archived, setArchived] = useState<{ order: number; detail: string } | null>(null)
    const valid = /^[0-9A-Za-z]{4,10}$/.test(code.trim())

    const reset = () => {
        setCode("")
        setResult(null)
        setError(null)
        setArchived(null)
    }

    const send = (restore: boolean) => {
        if (!valid) return
        setError(null)
        setResult(null)
        setArchived(null)
        mutate(
            `${MANAGERS_ORDERS}/import-logistics`,
            { code: code.trim().toUpperCase(), trip: tripId ? Number(tripId) : null, restore },
            {
                onSuccess: (data: ImportResult) => {
                    setResult(data)
                    if (data.created) {
                        toast.success(t("reys_order.import_done"))
                        refresh()
                    }
                },
                onError: (err: unknown) => {
                    const data = (err as { response?: { data?: { archived?: boolean | undefined; order: number; detail: string } | undefined } | undefined } | undefined)?.response?.data
                    if (data?.archived) {
                        setArchived({ order: data.order, detail: data.detail })
                        return
                    }
                    setError(errorText(err, t("reys_order.import_error")))
                },
            },
        )
    }

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        send(false)
    }

    return (
        <Modal size="max-w-md" modalKey={LOGISTICS_IMPORT_MODAL_KEY} titleInChildren onClose={reset}>
            <form onSubmit={submit} className="flex flex-col gap-4">
                <DialogHeader>
                    <DialogTitle className="font-normal">{t("reys_order.import_title")}</DialogTitle>
                    <DialogDescription>{t("reys_order.import_hint")}</DialogDescription>
                </DialogHeader>
                <Input
                    autoFocus
                    value={code}
                    maxLength={10}
                    placeholder="600CRI"
                    className="uppercase tracking-widest"
                    onChange={(e) => setCode(e.target.value.replace(/\s/g, ""))}
                />
                {error && <p className="text-sm text-destructive">{error}</p>}
                {archived && (
                    <div className="space-y-2 rounded border border-amber-300 bg-amber-50 p-3 text-sm dark:bg-amber-950/30">
                        <p>{archived.detail}</p>
                        <Button type="button" size="sm" loading={isPending} disabled={isPending} onClick={() => send(true)}>
                            {t("reys_order.import_unarchive")}
                        </Button>
                    </div>
                )}
                {result && (
                    <div className="rounded border p-3 text-sm">
                        <p className="font-medium">
                            {result.created ? t("reys_order.import_done") : t("reys_order.import_exists")}
                        </p>
                        <p>
                            {result.vehicle} · {result.route} · {result.date}
                        </p>
                        {result.other_vehicle && (
                            <p className="font-medium text-destructive">
                                {t("reys_order.import_other_vehicle", { vehicle: result.vehicle })}
                            </p>
                        )}
                        {result.trip && String(result.trip) !== String(tripId) && (
                            <Link
                                to="/manager-trips/manager-reys/$id"
                                params={{ id: String(result.trip) }}
                                className="text-primary underline"
                                onClick={closeModal}
                            >
                                {t("reys_order.open_trip", { id: result.trip })}
                            </Link>
                        )}
                    </div>
                )}
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={closeModal}>
                        {t("actions.cancel")}
                    </Button>
                    <Button type="submit" disabled={!valid || isPending} loading={isPending}>
                        {t("reys_order.import_submit")}
                    </Button>
                </DialogFooter>
            </form>
        </Modal>
    )
}
