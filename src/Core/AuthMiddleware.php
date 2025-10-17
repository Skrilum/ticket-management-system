<?php

namespace App\Core;

class AuthMiddleware
{
    public static function checkAuth()
    {
        if (!isset($_SESSION['user_id'])) {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Unauthorized']);
            exit();
        }
        return $_SESSION;
    }

    public static function checkAdmin()
    {
        $session = self::checkAuth();
        if ($session['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(['status' => 'error', 'message' => 'Admin access required']);
            exit();
        }
        return $session;
    }
}