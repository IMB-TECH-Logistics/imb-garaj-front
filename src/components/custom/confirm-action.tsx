import { ReactElement, cloneElement, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "../ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "../ui/dialog"

// Qaytarib bo'lmaydigan amal oldidan tasdiq oynasi (GARAJ-05-UI-65).
// `trigger` — bosilganda oyna ochiladigan tugma; tasdiqlansa `onConfirm` ishlaydi.
export default function ConfirmAction({
    trigger,
    title,
    description,
    onConfirm,
}: {
    trigger: ReactElement<{ onClick?: (() => void) | undefined }>
    title: string
    description?: string | undefined
    onConfirm: () => void
}) {
    const { t } = useTranslation()
    const [open, setOpen] = useState(false)
    // Oyna yopilganda fokus chaqirgan tugmaga qaytsin (trigger DialogTrigger emas).
    const opener = useRef<HTMLElement | null>(null)
    return (
        <>
            {cloneElement(trigger, {
                onClick: () => {
                    opener.current = document.activeElement as HTMLElement | null
                    setOpen(true)
                },
            })}
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent
                    className="max-w-md"
                    onCloseAutoFocus={(e) => {
                        const el = opener.current
                        if (el && el.isConnected) {
                            e.preventDefault()
                            el.focus()
                        }
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>{title}</DialogTitle>
                        <DialogDescription>{description}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2">
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            {t("actions.cancel")}
                        </Button>
                        <Button
                            onClick={() => {
                                setOpen(false)
                                onConfirm()
                            }}
                        >
                            {t("actions.confirm")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    )
}
