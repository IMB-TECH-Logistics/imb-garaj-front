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
import { useTranslation } from "react-i18next"
import type { DriverTransfer } from "./use-vehicle-submit"

type Props = {
    transfer: DriverTransfer | null
    pending: boolean
    onConfirm: () => void
    onCancel: () => void
}

/** G-36: "Ali hozir 01A123 da, shu mashinaga o'tkazilsinmi?" tasdiq oynasi. */
export default function DriverTransferDialog({ transfer, pending, onConfirm, onCancel }: Props) {
    const { t } = useTranslation()
    return (
        <AlertDialog open={!!transfer} onOpenChange={(open) => !open && onCancel()}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{t("settings.vehicles.driver_transfer_title")}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {t("settings.vehicles.driver_transfer_text", { driver: transfer?.driver_name, vehicle: transfer?.vehicle_number })}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>{t("actions.cancel")}</AlertDialogCancel>
                    <AlertDialogAction
                        disabled={pending}
                        onClick={(e) => {
                            e.preventDefault()
                            onConfirm()
                        }}
                    >
                        {t("settings.vehicles.driver_transfer_confirm")}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
