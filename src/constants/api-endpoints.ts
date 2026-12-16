/** ===== HR (legacy placeholders) ===== */

export const CLIENT_CODES = "hr/"
export const SELECTABLE_FILTER = "hr/"
export const SELECTABLE_USERS = "hr/"
export const CLIENTS_AVAILABLE = "hr/"
export const MANAGERS_ORDERS_CREATE = "hr/"
export const MANAGERS_ORDERS_NEW = "hr/"
export const SHIFTS = "hr/"

/** ===== AUTH & PROFILE ===== */
export const LOGIN = "auth/login"
export const LOGOUT = "auth/logout"
export const PROFILE = "profile"
export const AUTH_TENANTS = "auth/tenants"

/** ===== TRIPS ===== */
// Buyurtma to'lovlari backendda `checkout/order-cashflows/` (GET/POST, `<id>/` PATCH/DELETE); `trips/order-payments/` yo'q (404)
export const TRIPS_ORDERS_PAYMENT = "checkout/order-cashflows"
export const TRIPS_DRIVER_STATS = "trips/driver-stats"

/** ===== VEHICLES ===== */
export const VEHICLES = "vehicles"
export const VEHICLE_DOCUMENTS = "vehicles/documents"
export const VEHICLE_DOCUMENTS_DRIVERS = "vehicles/documents/drivers"
export const VEHICLE_DOCUMENTS_DOC_VEHICLE = "vehicles/documents/vehicle"
export const VEHICLE_DOCUMENTS_TRUCKS = "vehicles/documents/trucks"
export const VEHICLE_DOCUMENT_ALERTS = "vehicles/documents/alerts"
export const TECHNICAL_INSPECT = "vehicles/technical-inspection"
export const TECH_BASE = "vehicles/tech-base"
export const TECHNICAL_INSPECT_ALERTS = "vehicles/technical-inspection/alerts"
export const TECHNICAL_INSPECT_INSTALLED = "vehicles/technical-inspection/installed"

/** ===== ALERTS ===== */
export const ALERTS = "alerts"
export const ALERTS_COUNTS = "alerts/counts"
export const ALERTS_SETTINGS = "alerts/settings"
export const ALERTS_VEHICLE_SETTINGS = "alerts/vehicle-settings"

/** ===== CHECKOUT ===== */
export const CHECKOUT_BALANCES = "checkout/balances"
export const CHECKOUT_PENDING_COUNTS = "checkout/pending-counts"
export const ORDER_CASHFLOWS = "checkout/order-cashflows"
export const VEHICLES_CASHFLOWS = "checkout/vehicle-cashflows"
export const CASHFLOW_STATISTICS = "checkout/cashflow-statistic"

/** ===== USERS / DRIVERS / ROLES ===== */
export const SETTINGS_USERS = "users"
export const SETTINGS_ROLES = "users/roles"
export const USERS_PERMISSIONS = "users/permissions"
export const SETTINGS_DRIVERS = "users/drivers"
export const DRIVERS_BALANCE = "users/drivers/balance"

/** ===== REFERENCE DATA (moved from /common/ to dedicated domains) ===== */
export const SETTINGS_PETROL_STATIONS = "petrol-stations"
export const PETROL_STATIONS_OTHER_VEHICLES = "petrol-stations/other-vehicles"
export const SETTINGS_CUSTOMERS = "clients"
export const SETTINGS_DISTRIBUTORS = "distributors"
export const SETTINTS_PAYMENT_TYPE = "payment-types"
export const SETTINGS_VEHICLE_TYPE = "vehicle-types"
export const SETTINGS_GARAGE_AREAS = "garage-areas"
export const SETTINGS_CARGO_TYPE = "cargo-types"
export const SETTINGS_CARGO_TYPES = "cargo-types"
export const SETTINGS_EXPENSES = "expense-categories"

/** ===== PLACES (was /common/{countries,regions,districts}) ===== */
export const SETTINGS_COUNTRIES = "places/countries"
export const SETTINGS_REGIONS = "places/regions"
export const SETTINGS_DISTRICTS = "places/districts"

/** ===== ROUTES / DIRECTIONS (was /common/directions) ===== */
export const COMMON_DIRECTIONS = "routes"
export const COMMON_DIRECTIONS_LOADS = "routes/loads"
export const COMMON_DIRECTIONS_CLIENTS = "routes/clients"
export const COMMON_DIRECTIONS_CARGO_TYPES = "routes/cargo-types"
export const COMMON_DIRECTIONS_DISTRIBUTORS = "routes/distributors"


/** ===== SELECTABLE (was /common/selectable/*) ===== */
export const SETTINGS_SELECTABLE_VEHICLE_TYPE = "selectable/vehicle-type"
export const SETTINGS_SELECTABLE_USERS = "selectable/user"
export const SETTINGS_SELECTABLE_CLIENT = "selectable/client"
export const SETTINGS_SELECTABLE_DISTRICT = "selectable/district"
export const SETTINGS_SELECTABLE_REGION = "selectable/region"
export const SETTINGS_SELECTABLE_PAYMENT_TYPE = "selectable/payment-type"
export const SETTINGS_SELECTABLE_CARGO_TYPE = "selectable/cargo-type"
export const SETTINGS_SELECTABLE_EXPENSE_CATEGORY = "selectable/expense-category"
export const COMMON_SELECTABLE_VEHICLE_TYPE = "vehicle-types"

/** ===== DASHBOARD (was /owner/) ===== */
export const OWNER_MAIN_STATISTIC = "dashboard/main-statistic"
export const OWNER_TRIP_DAILY_STATISTIC = "dashboard/trip-daily-statistic"
export const OWNER_VEHICLE_EXPENSES = "dashboard/vehicle-expenses"
export const OWNER_MONTHLY_STATISTIC = "dashboard/monthly-statistic"
export const OWNER_INVESTORS = "dashboard/investors"

/** ===== MANAGER (BFF aggregator — unchanged) ===== */
export const MANAGERS_VEHICLES = "manager/vehicles"
export const MANAGERS_NO_LOCATION = "manager/vehicles/no-location"
export const MANAGERS_TRIPS = "manager/trips"
export const MANAGERS_EMPTY_LEGS = "manager/empty-legs"
export const MANAGERS_TRIPS_START_DATA = "manager/trips/start-data"
export const MANAGERS_ORDERS = "manager/orders"
export const MANAGERS_ORDERS_INTEGRATION_COUNT = "manager/orders/integration-count"
export const MANAGERS_EXPENSES = "manager/expense"
export const MANAGERS_INCOMES = "manager/income"
export const MANAGERS_CASHFLOW = "manager/cashflow"
export const MANAGERS_CASHFLOW_CURRENCY = "manager/cashflow/currency"
export const MANAGERS_CASHFLOW_TRIP_STAT = "manager/cashflow/trip"
export const MANAGERS_CASHFLOW_DRIVER_STAT = "manager/cashflow/driver"
export const MANAGERS_EXPENSE_CATEGORIES = "manager/expense/category"
export const MANAGERS_RUNS = "manager/runs"
export const MANAGERS_RUNS_FILTER_OPTIONS = "manager/runs/filter-options"
export const MANAGERS_DRIVER_SALARY = "manager/driver-salary"

/** ===== MOBILE (driver app — unchanged) ===== */
export const MOBILE_ORDER_UPDATE = "mobile/order-update"

/** ===== MONITORING (GPS routes & live tracking) ===== */
export const MONITORING_ROUTES = "monitoring/routes"
export const MONITORING_VEHICLE_QUEUE = "monitoring/vehicle-queue"
export const MONITORING_ROUTES_POLYLINE = "monitoring/routes/polyline"
export const MONITORING_LIVE_TRACKING = "monitoring/live-tracking"
// Append `/<tripId>/track` when calling: `${MONITORING_TRIP_TRACK}/${id}/track`
export const MONITORING_TRIP_TRACK = "monitoring/trips"
export const MONITORING_ORDERS = "monitoring/orders"
export const MONITORING_TRIPS_TRACKING = "monitoring/trips"
export const MONITORING_VEHICLES = "monitoring/vehicles"
export const MONITORING_STATUS_VEHICLES = "monitoring/status/vehicles"
export const MONITORING_GPS_LIVE = "monitoring/gps-live"
export const MONITORING_GPS_LIVE_TICKET = "monitoring/gps-live/ticket"
export const MONITORING_GARAGE_AREA = "monitoring/garage-area"
export const MONITORING_GPS_DEVICES = "monitoring/gps-devices"
export const MONITORING_GPS_LINK = "monitoring/gps-link"
export const MONITORING_ROUTE_NORMS = "monitoring/route-norms"
export const MONITORING_ROUTE_NORMS_SUMMARY = "monitoring/route-norms/summary"
export const MONITORING_ROUTE_NORMS_ORDERS = "monitoring/route-norms/orders"
export const MONITORING_ROUTE_NORMS_EXCEL = "monitoring/route-norms/excel"
export const MONITORING_GPS_HISTORY = "monitoring/gps-history"
export const MONITORING_GPS_HISTORY_DAYS = "monitoring/gps-history/days"
export const MONITORING_VEHICLE_LAST_ORDERS = "monitoring/vehicles/last-orders"
// Append `/<vehicleId>/last-order` when calling
export const MONITORING_VEHICLE_LAST_ORDER = "monitoring/vehicles"
export const MONITORING_LOGISTICS_STATS = "monitoring/stats"
export const MONITORING_STATUS_TIMELINE = "monitoring/status/timeline"
export const MONITORING_STATUS_GPS_TIMELINE = "monitoring/status/gps-timeline"
export const MONITORING_STATUS_ROUTE = "monitoring/status/route"
export const MONITORING_STATUS_ROWS = "monitoring/status/rows"

/** ===== WAREHOUSE / OMBOR ===== */
export const WAREHOUSE_FUEL_RESERVE = "warehouse/fuel-reserve/"
export const WAREHOUSE_FUEL_RESERVE_MOVES = "warehouse/fuel-reserve/moves/"
export const WAREHOUSE_UNITS = "warehouse/units"
export const WAREHOUSE_PRODUCTS = "warehouse/products"
export const WAREHOUSE_RECEIPTS = "warehouse/receipts"
export const WAREHOUSE_RECEIPT_LINES = "warehouse/receipts/lines"
export const WAREHOUSE_WITHDRAWALS = "warehouse/withdrawals"
export const WAREHOUSE_WITHDRAWAL_FILTERS = "warehouse/withdrawals/filters"
export const WAREHOUSE_SCAN = "warehouse/scan"
export const WAREHOUSE_LOW_STOCK = "warehouse/low-stock"
export const WAREHOUSE_ITEMS = "warehouse/items"
export const WAREHOUSE_OTHER_STOCK = "warehouse/other-stock"
export const WAREHOUSE_TRANSFERS = "warehouse/transfers"
export const WAREHOUSE_DEBTS = "warehouse/debts"
export const WAREHOUSE_DEBT_PAYMENTS = "warehouse/debts/payments"
export const WAREHOUSE_MY_DEBT = "warehouse/my-debt"

/** ===== CHECKOUT extras ===== */
export const CHECKOUT_TOP_UP = "checkout/top-up"
export const CHECKOUT_EXPENSE = "checkout/expense"
export const CHECKOUT_TRANSACTIONS = "checkout/transactions"
export const CHECKOUT_LOGS = "checkout/logs"
export const CHECKOUT_TRANSFER = "checkout/transfer"
export const CHECKOUT_REQUESTS = "checkout/requests"
export const CHECKOUT_REPORT_MONTHLY = "checkout/report/monthly"
export const CHECKOUT_SUMMARY = "checkout/summary"
export const KASSA_OVERVIEW = "checkout/kassa/overview"
export const KASSA_SUMMARY = "checkout/kassa/summary"
export const KASSA_PAYERS = "checkout/kassa/payers"
export const KASSA_DRIVER_LEDGER = "checkout/kassa/drivers"
export const KASSA_PAYMENT_REQUESTS = "checkout/payment-requests"
export const KASSA_PAYER_REPORTS = "checkout/payer-reports"
export const TRANSACTIONS = "transaction"
export const PETROL_STATIONS_STATS = "petrol-stations/stats"

/** ===== DRIVERS (Haydovchilar) ===== */
export const DRIVERS_STATS = "users/drivers/stats"
export const DRIVERS_OVERVIEW = "users/drivers"

/** ===== DRIVER SALARIES (route config) ===== */
export const DRIVER_SALARIES = "driver-salaries"
export const DRIVERS_LIST = "users/drivers/list"

export const LOGS_LIST = "logs"
export const LOGS_SECTION = "logs/section"

/** ===== BUYURTMALAR / DISPATCHER ORDERS ===== */
export const DISPATCHERS_WAITING_ORDERS = "dispatchers/waiting-orders"
export const DISPATCHERS_BOOK_ORDER = "dispatchers/book-order"
export const DISPATCHERS__WITHDRAW = "dispatchers/withdraw"
export const DISPATCHERS__CONTROL_WITHDRAW = "dispatchers/control-withdraw"
export const MANAGERS_ORDERS_DELETE = "managers/orders/delete"
export const ORDERS_FREEZE = "orders/freeze"
export const ORDERS_UNDO_FREEZE = "orders/undo-freeze"

/** ===== FINANCE (moliya dashboard) ===== */
export const FINANCE_SUMMARY = "finance/summary"
export const FINANCE_INCOME_EXPENSE = "finance/income-expense"
export const FINANCE_BALANCE = "finance/balance"
export const FINANCE_CATEGORIES = "finance/categories"
export const FINANCE_LEDGER = "finance/ledger"
export const FINANCE_DEBTORS = "finance/debtors"
export const FINANCE_CREDITORS = "finance/creditors"
export const FINANCE_FORECAST = "finance/forecast"

/** ===== AI ASSISTANT ===== */
export const AI_TG_LINK_CODE = "ai/tg/link-code"
export const AI_TG_LINKS = "ai/tg/links"
