import Image from "@/components/custom/image"
import { useTranslation } from "react-i18next"
import type { Passport } from "./types"

export const PassportPhotos = ({ photos }: { photos: Passport["photos"] }) => {
    const { t } = useTranslation()
    return (
        <section className="flex gap-3 overflow-x-auto pb-1">
            {photos.length ?
                photos.map((photo) => (
                    <figure
                        key={photo.url}
                        className="shrink-0 flex flex-col gap-1"
                    >
                        <Image
                            src={photo.url}
                            alt={photo.label}
                            className="h-36 w-52 rounded-lg object-cover"
                        />
                        <figcaption className="text-xs text-muted-foreground">
                            {photo.label}
                        </figcaption>
                    </figure>
                ))
            :   <p className="text-sm text-muted-foreground">
                    {t("tb.no_photos")}
                </p>
            }
        </section>
    )
}
