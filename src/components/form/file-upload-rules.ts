import type { TFunction } from "i18next"

type RulesArgs = {
    required: boolean
    multiple: boolean
    maxLength: number
    maxSize: number
    isCompressed: boolean
    t: TFunction
}

export const fileUploadValidate =
    ({ required, multiple, maxLength, maxSize, isCompressed, t }: RulesArgs) =>
    (value: unknown) => {
        const val = value as (File & File[]) | null | undefined
        const maxS = maxSize * 1024 * 1024
        let err = ""
        let valid = true

        if (required && (!val || (multiple && val.length === 0))) {
            err = t("ui.common.field_required")
            valid = false
        }

        if (multiple && val) {
            const totalSize = val?.reduce(
                (prev: number, current: File) => prev + (current?.size || 0),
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
    }
