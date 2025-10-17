-- Создание базы данных
CREATE DATABASE IF NOT EXISTS client_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE client_tracker;

-- Таблица пользователей
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('client', 'admin') DEFAULT 'client',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Таблица статусов
CREATE TABLE statuses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- Таблица тегов
CREATE TABLE tags (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    color VARCHAR(7) DEFAULT '#007bff'
);

-- Таблица обращений (тикетов)
CREATE TABLE tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status_id INT DEFAULT 1,
    user_id INT NOT NULL,
    admin_response TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (status_id) REFERENCES statuses(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Связующая таблица тегов и тикетов
CREATE TABLE ticket_tags (
    ticket_id INT,
    tag_id INT,
    PRIMARY KEY (ticket_id, tag_id),
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

-- Заполняем статусы
INSERT INTO statuses (name) VALUES 
('ToDo'),
('InProgress'),
('Ready For Review'),
('Done');

-- Заполняем теги
INSERT INTO tags (name, color) VALUES 
('tech issue', '#dc3545'),
('tech question', '#007bff'),
('fatal error', '#dc3545'),
('sales question', '#28a745'),
('urgent', '#ffc107');

-- Создаем тестового админа (пароль: admin123)
INSERT INTO users (username, password, role) VALUES 
('admin', '$2y$12$o.UzZ9BZG3WUtUAxi0XQi.Tko1hZArjA7NokfiJzvP.rPRFeVgEaO', 'admin');