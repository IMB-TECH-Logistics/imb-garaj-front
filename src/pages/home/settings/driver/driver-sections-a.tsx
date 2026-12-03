import { FormCheckbox } from "@/components/form/checkbox"
import { FormDatePicker } from "@/components/form/date-picker"
import { FormFormatNumberInput } from "@/components/form/format-number-input"
import FormInput from "@/components/form/input"
import { FormNumberInput } from "@/components/form/number-input"
import { normalizeDocNumber } from "@/lib/format-driver-docs"
import VehicleImagePicker from "@/pages/home/settings/vehicles/vehicle-image-picker"
import { FormCombobox } from "@/components/form/combobox"
import { useTranslation } from "react-i18next"
import { YesNo, CategoryPicker, type DriverSectionCtx } from "./driver-form-parts"

export const DriverPersonalSection = ({
    form,
    page,
    sectionCls,
    titleCls,
    gridCls,
    adultBefore,
    maritalOptions,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    {!page && <h3 className={titleCls}>{t("settings.driver.fio")}</h3>}
                    <div className={page ? "flex flex-col lg:flex-row gap-6 items-start" : "grid md:grid-cols-[180px_1fr] gap-4 items-start"}>
                    <div className={page ? "w-full lg:w-52 shrink-0" : undefined}>
                    <VehicleImagePicker
                        name="photo_file"
                        label={page ? "" : t("driver_form.photo")}
                        methods={form}
                        clearable
                        noPaste
                        maxSizeMB={10}
                    />
                    </div>
                    <div className={page ? `flex-1 w-full ${gridCls}` : "grid gap-4"}>
                    <FormInput
                        required
                        name="first_name"
                        maxLength={50}
                        label={t("form.first_name")}
                        methods={form}
                        placeholder={`${t("form.example")}: Ali`}
                    />

                    <FormInput
                        required
                        name="last_name"
                        maxLength={50}
                        label={t("form.last_name")}
                        methods={form}
                        placeholder={`${t("form.example")}: Karimov`}
                    />

                    <FormInput
                        name="driver.middle_name"
                        maxLength={100}
                        label={t("anketa.middle_name")}
                        methods={form}
                        placeholder={`${t("form.example")}: Murod o'g'li`}
                    />

                    <FormDatePicker
                        fullWidth
                        name="driver.birth_date"
                        label={t("anketa.birth_date")}
                        control={form.control}
                        placeholder={t("form.select_date")}
                        calendarProps={{ disabled: { after: adultBefore }, defaultMonth: adultBefore }}
                    />

                    <FormCombobox
                        name="driver.marital_status"
                        label={t("anketa.marital_status")}
                        options={maritalOptions}
                        control={form.control}
                        valueKey="id"
                        labelKey="name"
                        placeholder={t("anketa.choose")}
                    />

                    <FormInput
                        name="driver.address"
                        maxLength={255}
                        label={t("anketa.address")}
                        methods={form}
                        placeholder={`${t("form.example")}: Farg'ona sh., Mustaqillik ko'chasi 5`}
                    />
                    </div>
                    </div>
                </section>
        </>
    )
}

export const DriverPhonesSection = ({
    form,
    page,
    sectionCls,
    titleCls,
    gridCls,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    <h3 className={titleCls}>{t("settings.driver.phones")}</h3>
                    <div className={gridCls}>
                    <div className={page ? undefined : "md:col-span-2"}>
                        <FormFormatNumberInput
                            control={form.control}
                            format="+998 ## ### ## ##"
                            required
                            label={t("form.phone")}
                            name={"driver.phone"}
                            placeholder="+998 __ ___ __ __"
                        />
                    </div>

                    <FormFormatNumberInput
                        control={form.control}
                        format="+998 ## ### ## ##"
                        label={t("form.relative_phone_1")}
                        name={"driver.relative_phone_1"}
                        placeholder="+998 __ ___ __ __"
                    />

                    <FormInput
                        name="driver.relative_contact_1"
                        label={t("form.relative_contact_1")}
                        methods={form}
                        registerOptions={{ maxLength: { value: 255, message: t("settings.driver.max_255") } }}
                        placeholder={`${t("form.example")}: Akasi - Anvar`}
                    />

                    <FormFormatNumberInput
                        control={form.control}
                        format="+998 ## ### ## ##"
                        label={t("form.relative_phone_2")}
                        name={"driver.relative_phone_2"}
                        placeholder="+998 __ ___ __ __"
                    />

                    <FormInput
                        name="driver.relative_contact_2"
                        label={t("form.relative_contact_2")}
                        methods={form}
                        registerOptions={{ maxLength: { value: 255, message: t("settings.driver.max_255") } }}
                        placeholder={`${t("form.example")}: Akasi - Anvar`}
                    />
                    </div>
                </section>
        </>
    )
}

export const DriverDocumentsSection = ({
    form,
    page,
    sectionCls,
    titleCls,
    gridCls,
    currentDriver,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    <h3 className={titleCls}>{t("nav.documents")}</h3>
                    <div className={gridCls}>
                    <FormInput
                        required
                        registerOptions={{
                            setValueAs: normalizeDocNumber,
                            maxLength: {
                                value: 9,
                                message:
                                    t("settings.driver.passport_len"),
                            },
                        }}
                        uppercase={true}
                        name="driver.passport_serial"
                        label={t("form.passport")}
                        methods={form}
                        placeholder={`${t("form.example")}: AA1234567`}
                    />

                    <FormNumberInput
                        registerOptions={{
                            maxLength: {
                                value: 14,
                                message: t("settings.driver.digits_14"),
                            },
                            minLength: {
                                value: 14,
                                message: t("settings.driver.digits_14"),
                            },
                        }}
                        thousandSeparator={""}
                        required
                        name="driver.pinfl"
                        label={t("form.jshshir")}
                        control={form.control}
                        placeholder={`${t("form.example")}: 12345678901234`}
                    />

                    <FormInput
                        required
                        uppercase={true}
                        registerOptions={{ setValueAs: normalizeDocNumber }}
                        name="driver.driver_license"
                        label={t("form.license_number")}
                        methods={form}
                        placeholder={`${t("form.example")}: ABC1234567`}
                    />

                    <FormDatePicker
                        fullWidth
                        required
                        name="driver.driver_license_date"
                        label={t("form.license_expiry")}
                        control={form.control}
                        placeholder={t("form.select_date")}
                        calendarProps={
                            currentDriver?.id ?
                                {}
                            :   { disabled: { before: new Date() } }
                        }
                    />

                    <FormDatePicker
                        fullWidth
                        name="driver.license_issued_date"
                        label={t("anketa.license_issued")}
                        control={form.control}
                        placeholder={t("form.select_date")}
                        calendarProps={{ disabled: { after: new Date() } }}
                    />

                    <FormInput
                        name="driver.experience"
                        type="number"
                        min={0}
                        max={60}
                        registerOptions={{
                            min: { value: 0, message: t("anketa.years_range") },
                            max: { value: 60, message: t("anketa.years_range") },
                        }}
                        label={t("anketa.driving_years")}
                        methods={form}
                        placeholder={`${t("form.example")}: 8`}
                    />

                    <FormDatePicker
                        fullWidth
                        name="driver.hired_at"
                        label={t("form.hired_at")}
                        control={form.control}
                        placeholder={t("form.select_date")}
                        calendarProps={{ disabled: { after: new Date() } }}
                    />

                    <div className={page ? "sm:col-span-2 lg:col-span-3" : "md:col-span-2"}>
                        <CategoryPicker control={form.control} label={t("anketa.categories")} />
                    </div>

                    <div className={page ? "sm:col-span-2 lg:col-span-3 flex flex-wrap gap-x-6 gap-y-3" : "md:col-span-2 flex flex-wrap gap-x-6 gap-y-3"}>
                        <FormCheckbox
                            name="driver.can_go_abroad"
                            label={t("form.can_go_abroad")}
                            control={form.control}
                        />
                        <FormCheckbox
                            name="driver.has_adr"
                            label={t("anketa.adr")}
                            control={form.control}
                        />
                        <FormCheckbox
                            name="driver.has_international"
                            label={t("anketa.international")}
                            control={form.control}
                        />
                    </div>
                    </div>
                </section>
        </>
    )
}
