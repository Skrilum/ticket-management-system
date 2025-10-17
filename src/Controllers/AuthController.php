<?php

namespace App\Controllers;

use App\Models\User;

class AuthController
{
    private $userModel;

    public function __construct()
    {
        $this->userModel = new User();
    }

    public function login()
    {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['username']) || !isset($data['password'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Username and password required']);
            return;
        }

        $user = $this->userModel->findByUsername($data['username']);
        
        if ($user && password_verify($data['password'], $user['password'])) {
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['username'] = $user['username'];
            $_SESSION['role'] = $user['role'];
            
            echo json_encode([
                'status' => 'success', 
                'message' => 'Login successful',
                'user' => [
                    'id' => $user['id'],
                    'username' => $user['username'],
                    'role' => $user['role']
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'message' => 'Invalid credentials']);
        }
    }

    public function register()
    {
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['username']) || !isset($data['password'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Username and password required']);
            return;
        }

        // Проверяем, нет ли уже такого пользователя
        $existingUser = $this->userModel->findByUsername($data['username']);
        if ($existingUser) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Username already exists']);
            return;
        }

        $userId = $this->userModel->create($data['username'], $data['password']);
        
        echo json_encode([
            'status' => 'success', 
            'message' => 'User registered successfully',
            'user_id' => $userId
        ]);
    }

    public function logout()
    {
        session_destroy();
        echo json_encode(['status' => 'success', 'message' => 'Logged out successfully']);
    }
}