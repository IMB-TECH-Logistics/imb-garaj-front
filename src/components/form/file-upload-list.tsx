import { X } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Button } from "../ui/button"
import Spinner from "../ui/spinner"

type TProps = {
    fileArray: File[]
    isCompressing: boolean
    hideClearable: boolean
    disabled: boolean | undefined
    onChange: (v: unknown) => void
}

export function FileUploadList({ fileArray, isCompressing, hideClearable, disabled, onChange }: TProps) {
    const { t } = useTranslation()
    return (
        <article className={fileArray?.length ? "space-y-3 pt-4" : ""}>
                    {isCompressing && (
                        <div className="grid place-items-center pb-3">
                            <Spinner />
                        </div>
                    )}
                    <div className={fileArray.length ? "pb-3" : ""}>
                        {fileArray.map((file, index) => {
                            if (!(file instanceof File)) {
                                return null
                            }
                            const url = URL.createObjectURL(file)
                            return (
                                <main
                                    key={index}
                                    className="flex items-center justify-between gap-4"
                                >
                                    <a
                                        className="text-blue-500 inline-block truncate"
                                        target="_blank"
                                        href={url}
                                        rel="noreferrer noopener"
                                    >
                                        {file.name}
                                    </a>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        className="!text-destructive"
                                        icon={<X width={18} />}
                                        onClick={() =>
                                            onChange(
                                                fileArray.filter(
                                                    (_, i) => i !== index,
                                                ),
                                            )
                                        }
                                        disabled={disabled}
                                    />
                                </main>
                            )
                        })}
                    </div>
                    {fileArray.length > 0 && !hideClearable && (
                        <div className="grid place-items-end">
                            <Button
                                variant={"destructive"}
                                type="button"
                                onClick={() => onChange([])}
                                disabled={disabled}
                            >
                                {t("actions.reset")}
                            </Button>
                        </div>
                    )}
                </article>
    )
}
