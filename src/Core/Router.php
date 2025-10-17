<?php

namespace App\Core;

class Router
{
    private $routes = [];

    public function add($method, $path, $callback)
    {
        $this->routes[] = [
            'method' => $method,
            'path' => $path,
            'callback' => $callback
        ];
    }

    public function run()
    {
        $requestMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
        $requestUri = $_SERVER['REQUEST_URI'] ?? '/';
        
        // Убираем параметры запроса (все что после ?)
        $path = parse_url($requestUri, PHP_URL_PATH);
        
        // Убираем базовый путь проекта если он есть
        $basePath = '/client_tracker/public';
        if (strpos($path, $basePath) === 0) {
            $path = substr($path, strlen($basePath));
        }
        
        // Убираем index.php из пути если он есть
        if (strpos($path, '/index.php') === 0) {
            $path = substr($path, strlen('/index.php'));
        }

        // Если путь пустой - делаем корневой
        if (empty($path) || $path === '/') {
            $path = '/';
        }

        foreach ($this->routes as $route) {
            // Проверяем метод
            if ($route['method'] !== $requestMethod) {
                continue;
            }

            // Проверяем точное совпадение
            if ($route['path'] === $path) {
                return call_user_func($route['callback']);
            }

            // Проверяем параметрические маршруты (например /api/tickets/{id})
            if ($this->matchParametricRoute($route['path'], $path, $params)) {
                return call_user_func_array($route['callback'], $params);
            }
        }

        http_response_code(404);
        echo json_encode([
            'status' => 'error', 
            'message' => 'Route not found: ' . $requestMethod . ' ' . $path,
            'available_routes' => array_map(function($route) {
                return $route['method'] . ' ' . $route['path'];
            }, $this->routes)
        ]);
    }
    
    private function matchParametricRoute($routePath, $requestPath, &$params)
    {
        $routeParts = explode('/', $routePath);
        $requestParts = explode('/', $requestPath);

        if (count($routeParts) !== count($requestParts)) {
            return false;
        }

        $params = [];
        for ($i = 0; $i < count($routeParts); $i++) {
            if ($routeParts[$i] === $requestParts[$i]) {
                continue;
            }

            if (preg_match('/^{[a-zA-Z_][a-zA-Z0-9_]*}$/', $routeParts[$i])) {
                $params[] = $requestParts[$i];
                continue;
            }

            return false;
        }

        return true;
    }
}