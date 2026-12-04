-- =====================================================
-- Student Tax MIS - Database Schema (PostgreSQL)
-- =====================================================

-- Users (administrators and students)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(200) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'student')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add role column if upgrading from older schema
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='users' AND column_name='role'
  ) THEN
    ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'admin';
  END IF;
END $$;

-- Students (linked to user accounts for student portal access)
CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  user_id INT UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  program VARCHAR(100) NOT NULL,
  year INT NOT NULL CHECK (year >= 1 AND year <= 8),
  campus VARCHAR(100) DEFAULT 'Main Campus',
  faculty VARCHAR(100),
  option_field VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add new columns if upgrading from older schema
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='user_id') THEN
    ALTER TABLE students ADD COLUMN user_id INT UNIQUE REFERENCES users(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='campus') THEN
    ALTER TABLE students ADD COLUMN campus VARCHAR(100) DEFAULT 'Main Campus';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='faculty') THEN
    ALTER TABLE students ADD COLUMN faculty VARCHAR(100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='students' AND column_name='option_field') THEN
    ALTER TABLE students ADD COLUMN option_field VARCHAR(100);
  END IF;
END $$;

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
CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);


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
