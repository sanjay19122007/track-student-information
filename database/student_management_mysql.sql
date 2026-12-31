-- =============================================================================
-- Northgate Registrar - Student Management System
-- Standalone MySQL 8+ Schema & Initial Sample Seed Script
-- =============================================================================
-- Note: The live AI Studio deployment runs on Cloud SQL for PostgreSQL
-- with Drizzle ORM (see src/db/schema.ts). Use this script when deploying
-- or submitting against a MySQL 8.x database server.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS student_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management;

-- -----------------------------------------------------------------------------
-- 1. Admins Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  uid VARCHAR(128) NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  role ENUM('super_admin', 'admin', 'registrar') NOT NULL DEFAULT 'registrar',
  status ENUM('active', 'invited', 'disabled') NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_admins_email (email)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 2. Departments Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(12) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL UNIQUE,
  head_name VARCHAR(120) NOT NULL DEFAULT '',
  office_location VARCHAR(120) NOT NULL DEFAULT '',
  phone VARCHAR(30) NOT NULL DEFAULT '',
  email VARCHAR(191) NOT NULL DEFAULT '',
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_departments_code (code)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 3. Courses Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(160) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  duration_months INT NOT NULL DEFAULT 48,
  duration_label VARCHAR(60) NOT NULL DEFAULT '4 Years',
  credits INT NOT NULL DEFAULT 120,
  level ENUM('Undergraduate', 'Postgraduate', 'Diploma', 'Certificate') NOT NULL DEFAULT 'Undergraduate',
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_courses_department (department_id),
  CONSTRAINT fk_courses_department
    FOREIGN KEY (department_id) REFERENCES departments (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 4. Teachers Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS teachers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id VARCHAR(30) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  gender ENUM('Male', 'Female', 'Other') NOT NULL,
  qualification VARCHAR(120) NOT NULL DEFAULT '',
  specialization VARCHAR(160) NOT NULL DEFAULT '',
  department_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NULL,
  hire_date DATE NOT NULL,
  status ENUM('active', 'on_leave', 'inactive') NOT NULL DEFAULT 'active',
  avatar_url VARCHAR(500) NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_teachers_department (department_id),
  INDEX idx_teachers_course (course_id),
  CONSTRAINT fk_teachers_department
    FOREIGN KEY (department_id) REFERENCES departments (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_teachers_course
    FOREIGN KEY (course_id) REFERENCES courses (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 5. Students Table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  student_id VARCHAR(30) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  gender ENUM('Male', 'Female', 'Other') NOT NULL,
  date_of_birth DATE NOT NULL,
  address VARCHAR(400) NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  course_id INT UNSIGNED NOT NULL,
  admission_date DATE NOT NULL,
  status ENUM('active', 'graduated', 'on_leave', 'suspended') NOT NULL DEFAULT 'active',
  guardian_name VARCHAR(120) NOT NULL DEFAULT '',
  guardian_phone VARCHAR(30) NOT NULL DEFAULT '',
  avatar_url VARCHAR(500) NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX idx_students_department (department_id),
  INDEX idx_students_course (course_id),
  INDEX idx_students_admission_date (admission_date),
  CONSTRAINT fk_students_department
    FOREIGN KEY (department_id) REFERENCES departments (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_students_course
    FOREIGN KEY (course_id) REFERENCES courses (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Realistic Initial Testing Data
-- -----------------------------------------------------------------------------
INSERT INTO departments (code, name, head_name, office_location, phone, email, description) VALUES
  ('CS', 'Computer Science', 'Dr. Arthur Bennett', 'Turing Hall, Room 310', '+1 555-0101', 'cs-office@northgate.edu', 'Software engineering, algorithms, distributed systems, and computing theory.'),
  ('DS', 'Data Science', 'Dr. Claire Holloway', 'Bayes Pavilion, Suite 204', '+1 555-0102', 'ds-office@northgate.edu', 'Statistical modeling, machine learning, analytics engineering, and visualization.'),
  ('EE', 'Electrical Engineering', 'Prof. David Alvarez', 'Maxwell Wing, Room 118', '+1 555-0103', 'ee-office@northgate.edu', 'Circuits, embedded systems, power electronics, and telecommunications.'),
  ('BA', 'Business Administration', 'Prof. Hannah Brooks', 'Founders Hall, Floor 2', '+1 555-0104', 'ba-office@northgate.edu', 'Accounting, organizational leadership, finance, and operations management.'),
  ('ME', 'Mechanical Engineering', 'Dr. Thomas Okafor', 'Newton Labs, Room 405', '+1 555-0105', 'me-office@northgate.edu', 'Thermodynamics, CAD manufacturing, robotics, and fluid mechanics.')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO courses (code, title, department_id, duration_months, duration_label, credits, level, description) VALUES
  ('CS-101', 'B.S. Computer Science', (SELECT id FROM departments WHERE code = 'CS'), 48, '4 Years · 8 Semesters', 124, 'Undergraduate', 'Comprehensive foundation in algorithms, systems programming, databases, and software architecture.'),
  ('CS-201', 'M.S. Software Engineering', (SELECT id FROM departments WHERE code = 'CS'), 24, '2 Years · 4 Semesters', 60, 'Postgraduate', 'Advanced curriculum covering cloud architecture, testing strategy, and engineering leadership.'),
  ('DS-101', 'B.S. Data Science & Analytics', (SELECT id FROM departments WHERE code = 'DS'), 48, '4 Years · 8 Semesters', 120, 'Undergraduate', 'Probability, SQL warehousing, statistical inference, and applied machine learning.'),
  ('EE-101', 'B.E. Electrical Engineering', (SELECT id FROM departments WHERE code = 'EE'), 48, '4 Years · 8 Semesters', 128, 'Undergraduate', 'Signal processing, microcontroller systems, analog design, and energy grids.'),
  ('BA-101', 'Bachelor of Business Administration', (SELECT id FROM departments WHERE code = 'BA'), 36, '3 Years · 6 Semesters', 108, 'Undergraduate', 'Financial accounting, marketing strategy, business law, and supply chain operations.'),
  ('ME-101', 'B.E. Mechanical Engineering', (SELECT id FROM departments WHERE code = 'ME'), 48, '4 Years · 8 Semesters', 130, 'Undergraduate', 'Mechanics of materials, propulsion systems, precision machining, and robotics control.')
ON DUPLICATE KEY UPDATE title = VALUES(title);
