import { useTranslation } from "react-i18next"
import compressImg from "@/lib/compress-img"
import { cn } from "@/lib/utils"
import { X } from "lucide-react"
import { useState } from "react"
import { FileUploader } from "react-drag-drop-files"
import { Control, FieldValues, Path, useController } from "react-hook-form"
import { toast } from "sonner"
import { Button } from "../ui/button"
import Spinner from "../ui/spinner"
import FieldError from "./form-error"
import FieldLabel from "./form-label"
import PasteInput from "./paste-input"

type TProps<Form extends FieldValues> = {
    control: Control<Form>
    name: Path<Form>
    label?: string | undefined
    required?: boolean | undefined
    wrapperClassName?: string | undefined
    multiple?: boolean | undefined
    isCompressed?: boolean | undefined
    maxLength?: number | undefined
    maxSize?: number | undefined
    isPaste?: boolean | undefined
    dropAccept?: string[] | undefined
    hideError?: boolean | undefined
    hideClearable?: boolean | undefined
}

type FileType<Multiple extends boolean> =
    Multiple extends true ? FileList : File | null

export default function FileUpload<TForm extends FieldValues>({
    control,
    name,
    label,
    required = false,
    wrapperClassName,
    multiple = false,
    isCompressed = true,
    maxSize = 10,
    maxLength = 3,
    dropAccept = ["JPG", "PNG", "JPEG"],
    isPaste = true,
    hideError = true,
    hideClearable = false,
}: TProps<TForm>) {
    const maxS = maxSize * 1024 * 1024
    const { t } = useTranslation()
    const [isCompressing, setIsCompressing] = useState(false)
    const {
        field: { value, onChange, ...field },
        fieldState,
    } = useController({
        control,
        name,
        defaultValue: (multiple ? [] : undefined) as never,
        rules: {
            validate: (val) => {
                let err = ""
                let valid = true

                if (required && (!val || (multiple && val.length === 0))) {
                    err = t("ui.common.field_required")
                    valid = false
                }

                if (multiple && val) {
                    const totalSize = val?.reduce(
                        (prev: number, current: File) =>
                            prev + (current?.size || 0),
                        0,
                    )
                    if (val.length > maxLength) {
                        err = t("ui.upload.max_files", { count: maxLength })
                        valid = false
                    }
                    if (totalSize > maxS) {
                        err =
                            isCompressed ?
                                t("ui.upload.images_size_compressed", { size: maxSize })
                            :   t("ui.upload.images_size", { size: maxSize })
                        valid = false
                    }
                }

                if (!multiple && val && val.size > maxS) {
                    err =
                        isCompressed ?
                            t("ui.upload.image_size_compressed", { size: maxSize })
                        :   t("ui.upload.image_size", { size: maxSize })
                    valid = false
                }

                return valid || err
            },
        },
    })

    const fileArray: File[] =
        !multiple ?
            value ? [value]
            :   []
        :   value

    async function handleOnChange(files: File[]) {
        if (!files?.length) return

        const imageFiles = files.filter((f) => f.type.startsWith("image/"))
        const nonImageFiles = files.filter((f) => !f.type.startsWith("image/"))

        if (isCompressed && imageFiles.length > 0) {
            setIsCompressing(true)
            try {
                const compressedFiles = await Promise.all(
                    imageFiles.map((img) => compressImg(img)),
                )
                const validFiles = compressedFiles.filter(
                    (f): f is File => !!f,
                )

                if (validFiles.length < imageFiles.length) {
                    toast.error(
                        t("ui.upload.prepare_failed"),
                    )
                }

                const resultFiles = [...validFiles, ...nonImageFiles]
                if (!resultFiles.length) return

                onChange(
                    multiple ? [...resultFiles, ...fileArray] : resultFiles[0],
                )
            } catch {
                toast.error(t("ui.upload.compress_failed"))
            } finally {
                setIsCompressing(false)
            }
        } else {
            onChange(multiple ? [...files, ...fileArray] : files[0])
        }
    }

    return (
        <fieldset
            className={cn(
                "flex flex-col gap- min-w-48 w-full",
                wrapperClassName,
            )}
        >
            {label && (
                <FieldLabel isError={!!fieldState.error} required={required}>
                    {label}
                </FieldLabel>
            )}
            {isPaste && (
                <PasteInput
                    onFile={(file) => handleOnChange([file])}
                    disabled={field.disabled}
                />
            )}

            <FileUploader
                classes={cn(
                    "!h-40 !w-full !border-primary mt-4 flex justify-center items-center gap-3 [&_path]:!fill-primary [&_div]:flex-col [&_div]:!justify-center [&_div]:items-center [&_div]:!grow-0",
                    !!fieldState.error &&
                        "!border-destructive [&_path]:!fill-destructive",
                    field.disabled &&
                        "!border-muted-foreground [&_path]:!fill-muted-foreground pointer-events-none cursor-not-allowed",
                )}
                handleChange={
                    field.disabled ? undefined : (
                        (val: FileType<typeof multiple>) => {
                            if (multiple) {
                                handleOnChange(
                                    Array.from((val as FileList) || []),
                                )
                            } else {
                                handleOnChange([val as File])
                            }
                        }
                    )
                }
                multiple={multiple}
                name={field.name}
                types={dropAccept}
            />

            {fieldState.error && !hideError && (
                <FieldError>{fieldState.error?.message}</FieldError>
            )}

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
                                    disabled={field.disabled}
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
                            disabled={field.disabled}
                        >
                            {t("actions.reset")}
                        </Button>
                    </div>
                )}
            </article>
        </fieldset>
    )
}
