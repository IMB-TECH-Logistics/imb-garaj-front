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
            const walk = (o: Record<string, unknown>, prefix: string) => {
                for (const [k, v] of Object.entries(o)) {
                    const x = v as { message?: unknown; type?: unknown }
                    if (x && typeof x === "object" && "message" in x && "type" in x) errors[prefix + k] = String(x.message ?? "")
                    else if (x && typeof x === "object") walk(x as Record<string, unknown>, prefix + k + ".")
                }
            }
            walk(e as Record<string, unknown>, "")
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

/** Tayyor resolver funksiyasi bilan. */
export function runZodResolver(resolver: unknown, values: FieldValues, names: string[]) {
    return submit(() => useForm({ defaultValues: values, resolver: resolver as never }), names, {})
}
