CREATE DATABASE IF NOT EXISTS file_service_db;
USE file_service_db;

CREATE TABLE IF NOT EXISTS files (
    id VARCHAR(255) PRIMARY KEY,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL UNIQUE,
    mimetype VARCHAR(100),
    size BIGINT,
    upload_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    processing_status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
    processing_start_time DATETIME NULL,
    processing_end_time DATETIME NULL
);