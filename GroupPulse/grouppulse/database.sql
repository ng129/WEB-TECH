-- GroupPulse database schema (MySQL 5.7+ / MariaDB 10.2+)
-- The app creates these tables automatically on first run.
-- You can also import this file manually in phpMyAdmin.

CREATE TABLE IF NOT EXISTS projects (
  id          VARCHAR(40)  NOT NULL PRIMARY KEY,
  seq         INT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE,
  name        VARCHAR(80)  NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  start_date  DATE         NOT NULL,
  deadline    DATE         NOT NULL,
  demo        TINYINT(1)   NOT NULL DEFAULT 0,
  created_at  VARCHAR(40)  NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS members (
  id          VARCHAR(40)  NOT NULL PRIMARY KEY,
  seq         INT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE,
  project_id  VARCHAR(40)  NOT NULL,
  name        VARCHAR(60)  NOT NULL,
  student_id  VARCHAR(30)  NOT NULL,
  role        VARCHAR(50)  NOT NULL,
  UNIQUE KEY uq_member_student (project_id, student_id),
  CONSTRAINT fk_member_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tasks (
  id          VARCHAR(40)   NOT NULL PRIMARY KEY,
  seq         INT UNSIGNED  NOT NULL AUTO_INCREMENT UNIQUE,
  project_id  VARCHAR(40)   NOT NULL,
  title       VARCHAR(100)  NOT NULL,
  description VARCHAR(400)  NOT NULL DEFAULT '',
  hours       DECIMAL(6,2)  NOT NULL,
  deadline    DATE          NOT NULL,
  priority    ENUM('Low','Medium','High') NOT NULL,
  status      ENUM('Pending','In Progress','Completed') NOT NULL,
  assignee_id VARCHAR(40)   NULL,
  created_at  VARCHAR(40)   NOT NULL,
  CONSTRAINT fk_task_project  FOREIGN KEY (project_id)  REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_task_assignee FOREIGN KEY (assignee_id) REFERENCES members (id)  ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activities (
  id          VARCHAR(40)  NOT NULL PRIMARY KEY,
  seq         INT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE,
  project_id  VARCHAR(40)  NOT NULL,
  type        VARCHAR(20)  NOT NULL,
  text        TEXT         NOT NULL,
  member_id   VARCHAR(40)  NULL,
  time        VARCHAR(40)  NOT NULL,
  CONSTRAINT fk_activity_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
