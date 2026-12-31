-- Auto Đông Nam CRM — Idempotent Turso/SQLite schema initialization
CREATE TABLE IF NOT EXISTS "vehicles_customers" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "year" INTEGER,
    "contract_no" TEXT,
    "contract_date" TEXT,
    "invoice_no" TEXT,
    "invoice_date" TEXT,
    "delivery_date" TEXT,
    "order_status" TEXT,
    "sales_staff" TEXT,
    "customer_name" TEXT NOT NULL,
    "address" TEXT,
    "district" TEXT,
    "province" TEXT,
    "phones_raw" TEXT,
    "primary_phone" TEXT,
    "zalo_name" TEXT,
    "driver_phone" TEXT,
    "brand" TEXT,
    "vehicle_model" TEXT,
    "body_type" TEXT,
    "vin_chassis" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "license_plate" TEXT,
    "latest_km" INTEGER,
    "route_code" TEXT,
    "operation_notes" TEXT,
    "general_notes" TEXT,
    "care_status" TEXT NOT NULL DEFAULT 'DANG_CHAM',
    "zalo_status" TEXT,
    "service_status" TEXT,
    "last_care_date" DATETIME,
    "last_care_summary" TEXT,
    "next_followup_date" DATETIME,
    "search_index" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS "care_logs" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "vehicle_customer_id" INTEGER NOT NULL,
    "care_round" INTEGER NOT NULL DEFAULT 1,
    "care_date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "care_date_raw" TEXT,
    "next_followup_date" DATETIME,
    "maintenance_items" TEXT,
    "care_content" TEXT NOT NULL,
    "staff_name" TEXT NOT NULL DEFAULT 'CSKH Hương',
    "has_issue" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "care_logs_vehicle_customer_id_fkey" FOREIGN KEY ("vehicle_customer_id") REFERENCES "vehicles_customers" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "post_service_feedbacks" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "vehicle_customer_id" INTEGER NOT NULL,
    "care_log_id" INTEGER,
    "reported_date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "workshop_branch" TEXT NOT NULL DEFAULT 'Chưa xác định',
    "issue_summary" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'TRUNG_BINH',
    "ticket_status" TEXT NOT NULL DEFAULT 'MOI_GHI_NHAN',
    "resolution_note" TEXT,
    "resolved_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "post_service_feedbacks_vehicle_customer_id_fkey" FOREIGN KEY ("vehicle_customer_id") REFERENCES "vehicles_customers" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "post_service_feedbacks_care_log_id_fkey" FOREIGN KEY ("care_log_id") REFERENCES "care_logs" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "routes_config" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "route_group" INTEGER NOT NULL,
    "route_code" TEXT NOT NULL,
    "province_name" TEXT NOT NULL,
    "plate_prefix" TEXT,
    "workshop_point" TEXT,
    "districts_json" TEXT,
    "notes" TEXT,
    "updated_at" DATETIME NOT NULL
);

CREATE INDEX IF NOT EXISTS "care_logs_care_date_idx" ON "care_logs"("care_date");
CREATE INDEX IF NOT EXISTS "care_logs_next_followup_date_idx" ON "care_logs"("next_followup_date");
CREATE INDEX IF NOT EXISTS "care_logs_vehicle_customer_id_care_round_idx" ON "care_logs"("vehicle_customer_id", "care_round");
CREATE INDEX IF NOT EXISTS "post_service_feedbacks_ticket_status_reported_date_idx" ON "post_service_feedbacks"("ticket_status", "reported_date");
CREATE INDEX IF NOT EXISTS "post_service_feedbacks_vehicle_customer_id_idx" ON "post_service_feedbacks"("vehicle_customer_id");
CREATE INDEX IF NOT EXISTS "post_service_feedbacks_workshop_branch_idx" ON "post_service_feedbacks"("workshop_branch");
CREATE UNIQUE INDEX IF NOT EXISTS "routes_config_route_code_key" ON "routes_config"("route_code");
CREATE INDEX IF NOT EXISTS "routes_config_route_group_idx" ON "routes_config"("route_group");
CREATE INDEX IF NOT EXISTS "vehicles_customers_brand_idx" ON "vehicles_customers"("brand");
CREATE INDEX IF NOT EXISTS "vehicles_customers_care_status_idx" ON "vehicles_customers"("care_status");
CREATE INDEX IF NOT EXISTS "vehicles_customers_last_care_date_idx" ON "vehicles_customers"("last_care_date");
CREATE INDEX IF NOT EXISTS "vehicles_customers_latest_km_idx" ON "vehicles_customers"("latest_km");
CREATE INDEX IF NOT EXISTS "vehicles_customers_next_followup_date_idx" ON "vehicles_customers"("next_followup_date");
CREATE INDEX IF NOT EXISTS "vehicles_customers_order_status_idx" ON "vehicles_customers"("order_status");
CREATE INDEX IF NOT EXISTS "vehicles_customers_province_idx" ON "vehicles_customers"("province");
CREATE INDEX IF NOT EXISTS "vehicles_customers_route_code_idx" ON "vehicles_customers"("route_code");
CREATE INDEX IF NOT EXISTS "vehicles_customers_year_idx" ON "vehicles_customers"("year");
