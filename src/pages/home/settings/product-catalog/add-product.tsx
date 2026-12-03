import { Button } from "@/components/ui/button"
import { useTranslation } from "react-i18next"
import { ProductDurationSection } from "./product-duration-section"
import { ProductMainSection } from "./product-main-section"
import { useProductForm } from "./use-product-form"

const AddProductModal = () => {
    const { t } = useTranslation()
    const {
        form, control, handleSubmit, onSubmit, units, unitsLoading, unitName, isSerialized, isPending,
    } = useProductForm()

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="grid grid-cols-1 md:grid-cols-2 gap-4 p-1"
        >
            <ProductMainSection
                form={form}
                control={control}
                units={units}
                unitsLoading={unitsLoading}
                unitName={unitName}
                isSerialized={isSerialized}
            />
            <ProductDurationSection control={control} />

            <div className="md:col-span-2 flex items-center justify-end pt-1">
                <Button
                    className="min-w-36 w-full md:w-max"
                    type="submit"
                    loading={isPending}
                >
                    {t("actions.save")}
                </Button>
            </div>
        </form>
    )
}

export default AddProductModal
