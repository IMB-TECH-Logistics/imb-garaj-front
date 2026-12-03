import { Fragment, ReactNode } from "react"

export const inline = (s: string): ReactNode[] =>
    s.split(/(\*\*[^*]+\*\*)/g).map((chunk, i) =>
        chunk.startsWith("**") && chunk.endsWith("**") ?
            <strong key={i} className="font-semibold text-foreground">
                {chunk.slice(2, -2)}
            </strong>
        :   <Fragment key={i}>{chunk}</Fragment>,
    )

export const RichText = ({ text }: { text: string }) => {
    const blocks = text.split(/\n{2,}/)
    return (
        <div className="space-y-2.5 leading-relaxed text-[15px]">
            {blocks.map((b, i) => {
                const lines = b.split("\n")
                const isList = lines.every((l) => l.trim().startsWith("- "))
                if (isList)
                    return (
                        <ul key={i} className="list-disc pl-5 space-y-1 marker:text-muted-foreground">
                            {lines.map((l, j) => (
                                <li key={j}>{inline(l.trim().slice(2))}</li>
                            ))}
                        </ul>
                    )
                const head = lines.filter((l) => !l.trim().startsWith("- "))
                const items = lines.filter((l) => l.trim().startsWith("- "))
                return (
                    <div key={i} className="space-y-1">
                        {head.map((l, j) => (
                            <p key={j}>{inline(l)}</p>
                        ))}
                        {items.length > 0 && (
                            <ul className="list-disc pl-5 space-y-1 marker:text-muted-foreground">
                                {items.map((l, j) => (
                                    <li key={j}>{inline(l.trim().slice(2))}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

/* ---------- kutish paytidagi jonli holat («O'ylayapman… 12s») ---------- */
// Neytral so'zlar — aniq ish haqida da'vo qilmaydi (haqiqiy qadam kelgach o'sha ko'rsatiladi)
