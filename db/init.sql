-- AI Study Assistant - Database Initialization
-- This script runs automatically on first container start.

CREATE DATABASE IF NOT EXISTS ai_study_assistant
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ai_study_assistant;

-- Tables are created by SQLAlchemy on application startup.
-- This file is for any additional setup like granting permissions.

GRANT ALL PRIVILEGES ON ai_study_assistant.* TO 'studyuser'@'%';
FLUSH PRIVILEGES;
