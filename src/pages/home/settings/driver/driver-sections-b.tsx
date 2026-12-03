import { PasswordField } from "@/components/form/password-field"
import FormInput from "@/components/form/input"
import { Button } from "@/components/ui/button"
import { FormCombobox } from "@/components/form/combobox"
import { FormTextarea } from "@/components/form/textarea"
import { Plus, Trash2 } from "lucide-react"
import { useTranslation } from "react-i18next"
import { validateUsername } from "@/lib/reserved-username"
import { YesNo, type DriverSectionCtx } from "./driver-form-parts"

export const DriverJobsSection = ({
    form,
    page,
    sectionCls,
    jobs,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className={page ? "font-bold text-xl" : "text-sm font-semibold text-muted-foreground"}>{t("anketa.jobs")}</h3>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => jobs.append({ company: "", position: "", period: "", leave_reason: "" } as never)}
                        >
                            <Plus className="w-4 h-4" />
                            {t("actions.add")}
                        </Button>
                    </div>
                    {jobs.fields.length === 0 && (
                        <p className="text-sm text-muted-foreground">{t("anketa.no_jobs")}</p>
                    )}
                    <div className="flex flex-col gap-4">
                        {jobs.fields.map((f, i) => (
                            <div key={f.id} className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_1fr_auto] gap-3 items-end border-b last:border-b-0 pb-4 last:pb-0">
                                <FormInput name={`driver.previous_jobs.${i}.company` as never} label={t("anketa.job_company")} methods={form} maxLength={255} />
                                <FormInput name={`driver.previous_jobs.${i}.position` as never} label={t("anketa.job_position")} methods={form} maxLength={255} />
                                <FormInput name={`driver.previous_jobs.${i}.period` as never} label={t("anketa.job_period")} methods={form} maxLength={255} placeholder="2018 – 2022" />
                                <FormInput name={`driver.previous_jobs.${i}.leave_reason` as never} label={t("anketa.job_reason")} methods={form} maxLength={255} />
                                <Button aria-label={t("actions.delete")} type="button" size="icon" variant="ghost" className="text-destructive" onClick={() => jobs.remove(i)}>
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </section>
        </>
    )
}

export const DriverSkillsSection = ({
    form,
    sectionCls,
    titleCls,
    gridCls,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    <h3 className={titleCls}>{t("anketa.skills")}</h3>
                    <div className={gridCls}>
                        <FormInput
                            name="driver.vehicle_brands"
                            maxLength={255}
                            label={t("anketa.vehicle_brands")}
                            methods={form}
                            placeholder={`${t("form.example")}: MAN, FAW, DAF`}
                        />
                        <YesNo control={form.control} name="driver.can_repair" label={t("anketa.can_repair")} />
                        <YesNo control={form.control} name="driver.ready_for_long_trips" label={t("anketa.long_trips")} />
                    </div>
                </section>
        </>
    )
}

export const DriverExtraSection = ({
    form,
    sectionCls,
    titleCls,
    gridCls,
    healthOptions,
    hadAccident,
    health,
    convicted,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    <h3 className={titleCls}>{t("anketa.extra")}</h3>
                    <div className={gridCls}>
                        <div className="flex flex-col gap-3">
                            <YesNo control={form.control} name="driver.had_accident" label={t("anketa.accident")} />
                            {hadAccident === true && (
                                <FormTextarea
                                    name="driver.accident_note"
                                    label={t("anketa.accident_note")}
                                    methods={form}
                                    placeholder={t("anketa.accident_ph")}
                                />
                            )}
                        </div>
                        <div className="flex flex-col gap-3">
                            <FormCombobox
                                name="driver.health"
                                label={t("anketa.health_label")}
                                options={healthOptions}
                                control={form.control}
                                valueKey="id"
                                labelKey="name"
                                placeholder={t("anketa.choose")}
                            />
                            {health === "satisfactory" && (
                                <FormTextarea
                                    name="driver.health_note"
                                    label={t("anketa.health_note")}
                                    methods={form}
                                    placeholder={t("anketa.health_ph")}
                                />
                            )}
                        </div>
                        <div className="flex flex-col gap-3">
                            <YesNo control={form.control} name="driver.convicted" label={t("anketa.convicted")} />
                            {convicted === true && (
                                <FormTextarea
                                    name="driver.convicted_note"
                                    label={t("anketa.convicted_note")}
                                    methods={form}
                                    placeholder={t("anketa.convicted_ph")}
                                />
                            )}
                        </div>
                    </div>
                </section>
        </>
    )
}

export const DriverCredentialsSection = ({
    form,
    sectionCls,
    titleCls,
    gridCls,
    currentDriver,
}: DriverSectionCtx) => {
    const { t } = useTranslation()
    return (
        <>
                <section className={sectionCls}>
                    <h3 className={titleCls}>{t("settings.common.login_and_password")}</h3>
                    <div className={gridCls}>
                    <FormInput
                        required
                        name="username"
                        registerOptions={{ validate: validateUsername }}
                        label={t("auth.username")}
                        methods={form}
                        placeholder={`${t("form.example")}: ali.karimov`}
                    />

                    <PasswordField
                        required={!currentDriver?.id}
                        name="password"
                        label={t("auth.password")}
                        methods={form}
                        placeholder={
                            currentDriver?.id ?
                                t("form.enter_to_change")
                            :   `${t("form.example")}: SecurePass123!`
                        }
                    />
                    </div>
                </section>
        </>
    )
}
