import { useTranslation } from "react-i18next"
import { useNavigate, useSearch } from "@tanstack/react-router"
import { X } from "lucide-react"
import { Button, ButtonProps } from "../ui/button"
import { looseSearch } from "@/lib/router-search"

type Props = {
    keys?: string[] | undefined
}

export default function FilterClearButton({
    keys = [],
    ...props
}: Props & ButtonProps) {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const params = useSearch({ strict: false })

    function handleClick() {
        if (keys.length) {
            const ns: Record<string, boolean | string | undefined> = {}
            for (const key of keys) {
                ns[key] = undefined
            }
            navigate({
                search: looseSearch({
                    ...params,
                    ...ns,
                }),
            })
        } else
            navigate({
                search: looseSearch({}),
            })
    }


    return (
        <Button
            size="icon"
            variant="destructive"
            aria-label={t("page.clear_filters")}
            {...props}
            onClick={handleClick}
        >
            <X size={20}/>
        </Button>
    )
}
