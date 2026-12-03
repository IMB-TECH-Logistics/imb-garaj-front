import { useNavigate, useSearch } from "@tanstack/react-router"
import { useEffect, useRef } from "react"
import { useTranslation } from "react-i18next"
import { Input, InputProps } from "../ui/input"
import { DEBOUNCETIME } from "@/constants/default"
import { looseSearch } from "@/lib/router-search"

type ParamInputProps = {
    searchKey?: string | undefined
    pageKey?: string | undefined
    onEnter?: ((value: string) => void) | undefined
} & InputProps

export default function ParamInput({
    searchKey = "search",
    pageKey = "page",
    onEnter,
    ...props
}: ParamInputProps) {
    const navigate = useNavigate()
    const { t } = useTranslation()
    const params: Record<string, string | undefined> = useSearch({ strict: false })
    const inputRef = useRef<HTMLInputElement>(null)
    const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null)

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            onEnter?.(e.currentTarget.value)
            navigate({
                search: looseSearch({
                    ...params,
                    [pageKey]: undefined,
                }),
            })
        }
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value

        if (debounceTimeoutRef.current) {
            clearTimeout(debounceTimeoutRef.current)
        }
        debounceTimeoutRef.current = setTimeout(() => {
            navigate({
                search: looseSearch({
                    ...params,
                    [searchKey]: val || undefined,
                    [pageKey]: undefined,
                }),
            })
        }, DEBOUNCETIME)
    }

    useEffect(() => {
        return () => {
            if (debounceTimeoutRef.current) {
                clearTimeout(debounceTimeoutRef.current)
            }
        }
    }, [])

    return (
        <>
            <Input
                defaultValue={params[searchKey]}
                placeholder={`${t("actions.search")}...`}
                aria-label={props.placeholder ?? t("actions.search")}
                type="search"
                ref={inputRef}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                {...props}
            />
        </>
    )
}
