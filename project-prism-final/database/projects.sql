-- Project Prism MVP - add marketplace projects to the existing database.
-- Run as the MySQL administrator, not as prism_app.

USE project_prism;

CREATE TABLE IF NOT EXISTS projects (
    id INT NOT NULL AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(120) NOT NULL,
    category VARCHAR(40) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(120) NOT NULL,
    budget DECIMAL(10, 2) NOT NULL,
    project_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_projects_account FOREIGN KEY (user_id) REFERENCES accounts(id),
    CONSTRAINT chk_projects_budget CHECK (budget >= 0),
    CONSTRAINT chk_projects_category CHECK (category IN ('Photography', 'Videography', 'Photography & Videography'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Preserve existing accounts and users permissions.
GRANT SELECT, INSERT, UPDATE, DELETE ON project_prism.projects
TO 'prism_app'@'localhost';

SHOW CREATE TABLE projects;
SHOW GRANTS FOR 'prism_app'@'localhost';
