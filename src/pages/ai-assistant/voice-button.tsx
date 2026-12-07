import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Check, Loader2, Mic, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

const MAX_SECONDS = 120

const pickMime = () => {
    if (typeof MediaRecorder === "undefined") return ""
    for (const m of ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm", "audio/mp4"]) {
        if (MediaRecorder.isTypeSupported(m)) return m
    }
    return ""
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

/**
 * 🎙 Diktovka (ovoz → matn yozish maydoniga; darrov YUBORILMAYDI):
 *  bir marta bosing — yozish boshlanadi, ✓ bilan tugatasiz (✕ — bekor), matnni tahrirlab o'zingiz yuborasiz.
 * Ovoz garaj serverida matnga aylantiriladi; tashqi servisga yuborilmaydi.
 */
export const VoiceButton = ({
    disabled,
    busy,
    onRecorded,
}: {
    disabled?: boolean
    busy?: boolean
    onRecorded: (file: File) => void
}) => {
    const [recording, setRecording] = useState(false)
    const [seconds, setSeconds] = useState(0)
    const [level, setLevel] = useState(0)
    const recRef = useRef<MediaRecorder | null>(null)
    const chunksRef = useRef<Blob[]>([])
    const cancelRef = useRef(false)
    const timerRef = useRef<number | null>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const peakRef = useRef(0)
    const audioCtxRef = useRef<AudioContext | null>(null)
    const rafRef = useRef<number | null>(null)

    const cleanup = () => {
        if (timerRef.current) window.clearInterval(timerRef.current)
        timerRef.current = null
        if (rafRef.current) cancelAnimationFrame(rafRef.current)
        rafRef.current = null
        audioCtxRef.current?.close().catch(() => {})
        audioCtxRef.current = null
        streamRef.current?.getTracks().forEach((t) => t.stop())
        streamRef.current = null
        recRef.current = null
        setRecording(false)
        setSeconds(0)
        setLevel(0)
    }

    useEffect(() => () => cleanup(), [])

    const stop = (cancel = false) => {
        cancelRef.current = cancel
        if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop()
    }

    const start = async () => {
        if (typeof window !== "undefined" && !window.isSecureContext) {
            toast.error("Mikrofon faqat xavfsiz (https) ulanishda ishlaydi — saytni https:// manzil bilan oching")
            return
        }
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
            toast.error("Bu brauzer ovoz yozishni qo'llamaydi — Chrome yoki Edge'ning yangi versiyasidan foydalaning")
            return
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
            })
            streamRef.current = stream
            peakRef.current = 0
            try {
                const ctx = new AudioContext()
                const analyser = ctx.createAnalyser()
                analyser.fftSize = 1024
                ctx.createMediaStreamSource(stream).connect(analyser)
                audioCtxRef.current = ctx
                const buf = new Float32Array(analyser.fftSize)
                const tick = () => {
                    analyser.getFloatTimeDomainData(buf)
                    let peak = 0
                    for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i] ?? 0))
                    peakRef.current = Math.max(peakRef.current, peak)
                    setLevel(Math.min(1, peak * 4))
                    rafRef.current = requestAnimationFrame(tick)
                }
                tick()
            } catch {
                peakRef.current = 1 // o'lchab bo'lmasa — jimlik tekshiruvini o'tkazib yuboramiz
            }
            const mime = pickMime()
            const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
            chunksRef.current = []
            cancelRef.current = false
            rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
            rec.onstop = () => {
                const type = rec.mimeType || mime || "audio/webm"
                const blob = new Blob(chunksRef.current, { type })
                const cancelled = cancelRef.current
                const peak = peakRef.current
                cleanup()
                if (cancelled) return
                if (peak < 0.01) {
                    toast.error(
                        "Mikrofondan ovoz kelmayapti — mikrofon o'chiq (mute), Windows sozlamalarida brauzerga ruxsat yopiq " +
                            "yoki boshqa qurilma tanlangan. Manzil satridagi 🔒 → Mikrofon dan to'g'ri qurilmani tanlang.",
                        { duration: 9000 },
                    )
                    return
                }
                if (blob.size < 1500) {
                    toast("Ovoz juda qisqa — gapirib bo'lgach qo'yib yuboring")
                    return
                }
                const ext = type.includes("ogg") ? "ogg" : type.includes("mp4") ? "m4a" : "webm"
                onRecorded(new File([blob], `ovozli-savol.${ext}`, { type }))
            }
            recRef.current = rec
            rec.start(250)
            setRecording(true)
            setSeconds(0)
            timerRef.current = window.setInterval(() => {
                setSeconds((s) => {
                    if (s + 1 >= MAX_SECONDS) recRef.current?.stop()
                    return s + 1
                })
            }, 1000)
        } catch {
            cleanup()
            toast.error("Mikrofonga ruxsat berilmadi — brauzer sozlamasidan ruxsat bering")
        }
    }

    if (recording) {
        return (
            <div
                className="flex select-none items-center gap-1 rounded-full bg-red-500/10 py-0.5 pl-3 pr-0.5"
            >
                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                <span className="w-10 text-xs tabular-nums text-red-600">{fmt(seconds)}</span>
                <span className="flex h-4 items-end gap-[2px]" title="Ovoz darajasi — gapirganda qimirlashi kerak">
                    {[0.15, 0.35, 0.55, 0.75, 0.9].map((t) => (
                        <span
                            key={t}
                            className={cn("w-[3px] rounded-sm transition-all", level >= t ? "bg-red-500" : "bg-red-500/20")}
                            style={{ height: `${30 + t * 70}%` }}
                        />
                    ))}
                </span>
                <>
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-8 w-8 rounded-full text-muted-foreground"
                            onClick={() => stop(true)}
                            title="Bekor qilish"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                        <Button
                            type="button"
                            size="icon"
                            className="h-8 w-8 rounded-full bg-red-500 hover:bg-red-600"
                            onClick={() => stop(false)}
                            title="Tugatish — matn yozish maydoniga tushadi"
                        >
                            <Check className="h-4 w-4" />
                        </Button>
                </>
            </div>
        )
    }
    return (
        <Button
            type="button"
            size="icon"
            variant="ghost"
            disabled={disabled}
            className="h-9 w-9 rounded-full text-muted-foreground"
            onClick={start}
            title="Ovoz bilan yozish: bosing, gapiring, ✓ bilan tugating — matn yozish maydoniga tushadi"
        >
            {busy ?
                <Loader2 className="h-[18px] w-[18px] animate-spin" />
            :   <Mic className="h-[18px] w-[18px]" />}
        </Button>
    )
}
