import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { FileUploader } from "react-drag-drop-files"
import { Control, FieldValues, Path, useController } from "react-hook-form"
import FieldError from "./form-error"
import FieldLabel from "./form-label"
import PasteInput from "./paste-input"
import { makeFilesHandler } from "./file-upload-change"
import { FileUploadList } from "./file-upload-list"
import { fileUploadValidate } from "./file-upload-rules"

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
            validate: fileUploadValidate({ required, multiple, maxLength, maxSize, isCompressed, t }),
        },
    })

    const fileArray: File[] =
        !multiple ?
            value ? [value]
            :   []
        :   value

    const handleOnChange = makeFilesHandler({ t, multiple, isCompressed, fileArray, onChange, setIsCompressing })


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

            <FileUploadList
                fileArray={fileArray}
                isCompressing={isCompressing}
                hideClearable={hideClearable}
                disabled={field.disabled}
                onChange={onChange}
            />
        </fieldset>
    )
}
