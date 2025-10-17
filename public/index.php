<?php
error_reporting(E_ALL & ~E_NOTICE);

require_once __DIR__ . '/../vendor/autoload.php';

use App\Core\Database;
use App\Core\Router;
use App\Controllers\AuthController;
use App\Controllers\AdminController;
use App\Controllers\TagController;
use App\Controllers\StatusController;
use App\Controllers\TicketController;

// Базовые настройки
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");

// Обработка preflight OPTIONS запроса
if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Инициализация базы данных
try {
    $db = Database::getInstance();
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database connection failed"]);
    exit();
}

// Инициализация сессий
session_start();

// Настройка роутера
$router = new Router();

// Default API
$router->add('GET', '/', function() {
    header("Content-Type: text/html; charset=UTF-8");
    readfile('index.html');
});

// Auth routes
$router->add('POST', '/api/login', [new AuthController(), 'login']);
$router->add('POST', '/api/register', [new AuthController(), 'register']);
$router->add('POST', '/api/logout', [new AuthController(), 'logout']);

// Admin routes
$router->add('GET', '/api/admin/tickets', [new AdminController(), 'getAllTickets']);
$router->add('PUT', '/api/admin/tickets/{id}', [new AdminController(), 'updateTicket']);
$router->add('GET', '/api/admin/tickets/{id}', [new AdminController(), 'getTicketDetails']);

// Tag CRUD routes
$router->add('GET', '/api/admin/tags', [new TagController(), 'getAll']);
$router->add('POST', '/api/admin/tags', [new TagController(), 'create']);
$router->add('PUT', '/api/admin/tags/{id}', [new TagController(), 'update']);
$router->add('DELETE', '/api/admin/tags/{id}', [new TagController(), 'delete']);

// Status CRUD routes
$router->add('GET', '/api/admin/statuses', [new StatusController(), 'getAll']);
$router->add('POST', '/api/admin/statuses', [new StatusController(), 'create']);
$router->add('PUT', '/api/admin/statuses/{id}', [new StatusController(), 'update']);
$router->add('DELETE', '/api/admin/statuses/{id}', [new StatusController(), 'delete']);

// Client ticket routes (добавляем если еще нет)
$router->add('POST', '/api/tickets', [new TicketController(), 'create']);
$router->add('GET', '/api/tickets', [new TicketController(), 'getMyTickets']);
$router->add('GET', '/api/tickets/{id}', [new TicketController(), 'getTicket']);

// Запуск роутера
$router->run();