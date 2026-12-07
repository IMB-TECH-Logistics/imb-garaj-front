import {
    Activity,
    Bot,
    BarChart3,
    Boxes,
    Coins,
    CreditCard,
    Settings,
    Truck,
    Wrench,
    User,
    Users,
    Wallet,
    Contact,
    FileSpreadsheet,
    Landmark,
} from "lucide-react"
import type { TFunction } from "i18next"
import type { MenuItem } from "./menu-utils"

type MenuFlags = {
    kassaV2: boolean
    kassaDriverCash?: boolean | undefined
    investorsV1: boolean
    kontragentOn: boolean
    bankOn: boolean
    finReportOn: boolean
}

// GARAJ-05-UI-05: firma sozlamasi (kontragent/bank/investor rejimi) bilan menyudan olib tashlangan
// sahifalar ham "ma'lum" yo'l — ular URL orqali ochilsa qobiq emas, "Ruxsat yo'q" ko'rsatiladi.
export const buildMenuItems = (
    t: TFunction,
    { kassaV2, kassaDriverCash, investorsV1, kontragentOn, bankOn, finReportOn }: MenuFlags,
): MenuItem[] => [
            {
                label: t("nav.manager"),
                icon: <User size={18} />,
                path: "/managers",
                extraPaths: ["/manager-trips"],
                items: [
                    {
                        label: t("nav.vehicles"),
                        path: "/managers",
                        extraPaths: ["/manager-trips"],
                        allowKey: "manager_vehicles_view",
                    },
                    {
                        label: t("nav.tech_check"),
                        path: "/technic-check",
                        allowKey: "manager_tech_check_view",
                    },
                    {
                        label: t("nav.petrol"),
                        path: "/petrol-stations",
                        allowKey: "settings_petrol_stations_view",
                    },
                ],
            },
            {
                label: t("nav.kassa"),
                icon: <CreditCard width={18} />,
                path: "/kassa",
                ...(kassaV2
                    ? { allowKeys: ["kassa_cashier_view", "kassa_cashier_control"] }
                    : kassaDriverCash
                      ? {
                            allowKey: "manager_cashflow_view",
                            allowKeys: ["kassa_payer_view", "kassa_payment_requests_view", "kassa_cashier_view"],
                        }
                      : // G-76=1: eski (standart) kassa rejimida sahifa faqat manager_cashflow_view bilan ochiladi (G-57) —
                        // kassirga (faqat kassa_cashier_view) menyuda Kassa ko'rsatilmaydi.
                        { allowKey: "manager_cashflow_view" }),
            },
            ...(kassaV2 ?
                [
                    {
                        label: t("nav.office_fund", { defaultValue: "Ofis fondi" }),
                        icon: <Wallet width={18} />,
                        path: "/ofis-fondi",
                        allowKeys: ["kassa_cashier_view", "kassa_cashier_control", "investor_view", "investor_control"],
                    },
                ]
            :   []),
            ...(bankOn ?
                [
                    {
                        label: t("nav.bank"),
                        icon: <Landmark width={18} />,
                        path: "/bank",
                        allowKeys: ["kassa_cashier_view", "kassa_cashier_control", "settings_petrol_stations_view", "bank_approve_control"],
                    },
                ]
            :   []),
            {
                label: t("nav.accounting"),
                icon: <Wallet width={18} />,
                path: "/buxgalteriya",
                allowKey: "accounting_view",
            },
            {
                label: t("nav.investor"),
                icon: <Truck width={18} />,
                path: "/truck",
                extraPaths: ["/truck-detail"],
                allowKey: "financial_result_view",
            },
            ...(finReportOn ?
                [
                    {
                        label: t("nav.fin_report"),
                        icon: <FileSpreadsheet width={18} />,
                        path: "/moliyaviy-hisobot",
                        allowKeys: ["fin_report_view", "fin_report_control"],
                    },
                ]
            :   []),
            investorsV1 ?
                {
                    label: t("nav.investor_dashboard"),
                    icon: <BarChart3 width={18} />,
                    path: "/investor-ulush",
                    items: [
                        { label: t("nav.investor_shares"), path: "/investor-ulush", allowKey: "investor_view" },
                        {
                            label: t("nav.investor_list", { defaultValue: "Investorlar" }),
                            path: "/investor-royxati",
                            allowKey: "investor_view",
                        },
                        {
                            label: t("nav.investor_ledger", { defaultValue: "Oldi-berdi" }),
                            path: "/investor-oldi-berdi",
                            allowKey: "investor_view",
                        },
                        {
                            label: t("nav.investor_leasing", { defaultValue: "Lizing" }),
                            path: "/investor-lizing",
                            allowKey: "investor_view",
                        },
                    ],
                }
            :   {
                    label: t("nav.investor_dashboard"),
                    icon: <BarChart3 width={18} />,
                    path: "/investorlar",
                    items: [
                        {
                            label: t("nav.investor_results"),
                            path: "/investorlar",
                            ...(finReportOn
                                ? { allowKeys: ["fin_report_view", "fin_report_control"] }
                                : { allowKey: "investor_view" }),
                        },
                    ],
                },
            ...(kontragentOn ?
                [
                    {
                        label: t("nav.contragents"),
                        icon: <Contact width={18} />,
                        path: "/kontragentlar",
                        allowKeys: ["kontragent_view", "kontragent_control"],
                    },
                ]
            :   []),
            {
                label: t("nav.drivers"),
                icon: <Users width={18} />,
                path: "/haydovchilar",
                allowKey: "hr_drivers_view",
            },
            {
                label: t("nav.tech_base"),
                icon: <Wrench width={18} />,
                path: "/texnik-baza",
                allowKey: "tech_base_view",
            },
            {
                label: t("nav.monitoring"),
                icon: <Activity width={18} />,
                path: "/monitoring",
                extraPaths: ["/route-norms", "/vehicle-queue"],
                items: [
                    {
                        label: t("nav.monitoring"),
                        path: "/monitoring",
                        allowKey: "monitoring_view",
                    },
                    {
                        label: t("nav.vehicle_queue"),
                        path: "/vehicle-queue",
                        allowKey: "monitoring_view",
                    },
                    {
                        label: t("nav.route_norms"),
                        path: "/route-norms",
                        allowKey: "route_norms_view",
                    },
                ],
            },
            {
                label: t("nav.ai_assistant"),
                icon: <Bot width={18} />,
                path: "/ai-assistant",
                allowKey: "ai_assistant_view",
            },
            {
                label: t("nav.warehouse"),
                icon: <Boxes width={18} />,
                path: "/ombor",
                allowKey: "warehouse_view",
            },
            ...(investorsV1 ?
                []
            :   [
                    {
                        label: t("nav.finance"),
                        icon: <Coins width={18} />,
                        path: "/moliya",
                        allowKey: "finance_view",
                    },
                ]),
            {
                label: t("nav.settings"),
                icon: <Settings width={18} />,
                path: "/locations",
                items: [
                    {
                        label: t("nav.locations"),
                        path: "/locations",
                        allowKey: "settings_locations_view",
                    },
                    {
                        label: t("nav.directions"),
                        path: "/route-configs",
                        allowKey: "settings_directions_view",
                    },
                    {
                        label: t("nav.drivers"),
                        path: "/drivers",
                        allowKey: "settings_drivers_view",
                    },
                    {
                        label: t("nav.trucks"),
                        path: "/vehicles",
                        allowKey: "settings_vehicles_view",
                    },
                    {
                        label: t("nav.documents"),
                        path: "/documents",
                        allowKey: "settings_documents_view",
                    },
                    {
                        label: t("nav.alerts"),
                        path: "/alerts",
                        allowKey: "settings_alerts_view",
                    },
                    {
                        label: t("nav.users"),
                        path: "/users",
                        allowKey: "settings_users_view",
                    },
                    {
                        label: t("nav.roles"),
                        path: "/roles",
                        allowKey: "settings_roles_view",
                    },
                    {
                        label: t("nav.customers"),
                        path: "/customers",
                        allowKey: "settings_customers_view",
                    },
                    {
                        label: t("nav.distributors"),
                        path: "/distributors",
                        allowKey: "settings_distributors_view",
                    },
                    {
                        label: t("nav.truck_types"),
                        path: "/vehicle-types",
                        allowKey: "settings_vehicle_types_view",
                    },
                    {
                        label: t("nav.garage_areas"),
                        path: "/garage-areas",
                        allowKey: "settings_garage_areas_view",
                    },
                    {
                        label: t("nav.cargo_types"),
                        path: "/cargo-types",
                        allowKey: "settings_cargo_types_view",
                    },
                    {
                        label: t("nav.payment_types"),
                        path: "/payment-types",
                        allowKey: "settings_payment_types_view",
                    },
                    {
                        label: t("nav.expense_types"),
                        path: "/expense-types",
                        allowKey: "settings_expense_types_view",
                    },
                    {
                        label: t("nav.monthly_rates"),
                        path: "/driver-salaries",
                        allowKey: "settings_driver_salaries_view",
                    },
                    ...(investorsV1 ?
                        []
                    :   [
                            {
                                label: t("nav.warehouse"),
                                path: "/product-catalog",
                                allowKeys: ["settings_products_view", "settings_products_control"],
                                ownerOnly: true,
                            },
                        ]),
                    {
                        label: t("nav.activity_log"),
                        path: "/logs",
                        allowKey: "logs_view",
                    },
                ],
            },
        ]
