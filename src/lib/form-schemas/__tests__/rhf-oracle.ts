import { zodResolver } from "@hookform/resolvers/zod"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { useForm, type FieldValues, type RegisterOptions, type UseFormReturn } from "react-hook-form"
import type { ZodTypeAny } from "zod"

export type Outcome = { errors: Record<string, string>; data: unknown }

async function submit(
    mount: () => UseFormReturn<FieldValues>,
    names: string[],
    rules: Record<string, RegisterOptions<FieldValues>>,
): Promise<Outcome> {
    let form!: UseFormReturn<FieldValues>
    const C = () => {
        form = mount()
        return null
    }
    renderToString(createElement(C))
    for (const n of names) form.register(n, rules[n] ?? {})
    let data: unknown = null
    const errors: Record<string, string> = {}
    await form.handleSubmit(
        (d) => {
            data = d
        },
        (e) => {
            for (const [k, v] of Object.entries(e)) errors[k] = String((v as { message?: string }).message ?? "")
        },
    )()
    return { errors, data }
}

/** Eski xulq: RHF ning o'zining `register(name, rules)` tekshiruvi (FormInput/Controller qoidalari). */
export function runNative(
    rules: Record<string, RegisterOptions<FieldValues>>,
    values: FieldValues,
) {
    const names = Object.keys(rules)
    return submit(() => useForm({ defaultValues: values }), names, rules)
}

/** Yangi xulq: zodResolver. */
export function runZod(schema: ZodTypeAny, values: FieldValues, names: string[]) {
    return submit(
        () => useForm({ defaultValues: values, resolver: zodResolver(schema) as never }),
        names,
        {},
    )
}
