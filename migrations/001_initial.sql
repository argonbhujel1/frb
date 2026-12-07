-- Apply once to the Neon/PostgreSQL database before deploying with APP_ENV=production.
CREATE TABLE IF NOT EXISTS shop (
  id BIGSERIAL PRIMARY KEY,
  shop_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_shop_email ON shop(email);

CREATE TABLE IF NOT EXISTS repair_job (
  id BIGSERIAL PRIMARY KEY,
  job_code VARCHAR(24) NOT NULL UNIQUE,
  shop_id BIGINT NOT NULL REFERENCES shop(id) ON DELETE CASCADE,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(32),
  device_model VARCHAR(120) NOT NULL,
  issue_type VARCHAR(120) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'New',
  ownership_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  consent_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ix_repair_job_job_code ON repair_job(job_code);
CREATE INDEX IF NOT EXISTS ix_repair_job_shop_id ON repair_job(shop_id);
