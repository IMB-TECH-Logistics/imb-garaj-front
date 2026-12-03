import { RefObject, useEffect } from "react"

export function setNative(el: HTMLInputElement, text: string) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set
    setter?.call(el, text)
    el.dispatchEvent(new Event("input", { bubbles: true }))
}

// Kasr xatosi turganda forma yuborilmaydi: ko'rinib turgan qiymat ("0.0", "1 500 000.") o'zi bilan saqlanib,
// foydalanuvchi yozgan ".5" jimgina yo'qolmasin (resolver'li formalarda `rules` ishlamaydi, shuning uchun submit ushlanadi).
export function useWholeSubmitBlock(inputEl: RefObject<HTMLInputElement | null>, wholeError: boolean) {
    useEffect(() => {
        const form = inputEl.current?.closest("form")
        if (!wholeError || !form) return
        const block = (e: Event) => {
            e.preventDefault()
            e.stopPropagation()
        }
        form.addEventListener("submit", block, true)
        return () => form.removeEventListener("submit", block, true)
    }, [wholeError, inputEl])
}

export function useFracSubmitBlock(
    inputEl: RefObject<HTMLInputElement | null>,
    frac: boolean,
    scale: number,
    fracBad: () => boolean,
    setFracError: (v: boolean) => void,
) {
    useEffect(() => {
        const form = inputEl.current?.closest("form")
        if (!frac || !form) return
        const block = (e: Event) => {
            if (!fracBad()) return
            e.preventDefault()
            e.stopPropagation()
            setFracError(true)
        }
        form.addEventListener("submit", block, true)
        return () => form.removeEventListener("submit", block, true)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [frac, scale])
}
