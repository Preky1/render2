-- =====================================================
-- Student Tax MIS - Database Schema (PostgreSQL)
-- =====================================================

-- Users (administrators)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(200) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Students
CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  program VARCHAR(100) NOT NULL,
  year INT NOT NULL CHECK (year >= 1 AND year <= 8),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payments (a student can have many payments)
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  student_id INT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  payment_reference VARCHAR(100) UNIQUE NOT NULL,
  payment_date DATE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PAID', 'PENDING')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_payments_student_id ON payments(student_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_students_student_id ON students(student_id);

-- =====================================================
-- First administrator account
-- =====================================================
-- The password below is a bcrypt hash of "Admin123!" (default admin password).
-- CHANGE IT after your first login, or better: delete this row and create
-- your own admin with the script  backend/scripts/createAdmin.js
--
-- INSERT INTO users (name, email, password)
-- VALUES (
--   'Administrator',
--   'admin@studenttax.com',
--   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldF0GqXnH5BkE0nR5i2' -- replace with your own hash
-- );

-- =====================================================
-- Helper: generate a bcrypt hash for a new admin
-- Run:  node backend/scripts/createAdmin.js
-- =====================================================
