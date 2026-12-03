import type { TFunction } from "i18next"
import { toast } from "sonner"
import compressImg from "@/lib/compress-img"

type ChangeArgs = {
    t: TFunction
    multiple: boolean
    isCompressed: boolean
    fileArray: File[]
    onChange: (v: unknown) => void
    setIsCompressing: (v: boolean) => void
}

export const makeFilesHandler =
    ({ t, multiple, isCompressed, fileArray, onChange, setIsCompressing }: ChangeArgs) =>
    async (files: File[]) => {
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
                    toast.error(t("ui.upload.prepare_failed"))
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
