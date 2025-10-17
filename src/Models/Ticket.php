<?php

namespace App\Models;

use App\Core\Model;

class Ticket extends Model
{
    public function create($title, $description, $userId)
    {
        $sql = "INSERT INTO tickets (title, description, user_id, status_id) VALUES (?, ?, ?, 1)";
        $this->executeQuery($sql, [$title, $description, $userId]);
        return $this->db->lastInsertId();
    }

    public function findByUserId($userId)
    {
        $sql = "SELECT t.*, s.name as status_name 
                FROM tickets t 
                LEFT JOIN statuses s ON t.status_id = s.id 
                WHERE t.user_id = ? 
                ORDER BY t.created_at DESC";
        $stmt = $this->executeQuery($sql, [$userId]);
        return $stmt->fetchAll();
    }

    public function findById($id)
    {
        $sql = "SELECT t.*, s.name as status_name, u.username 
                FROM tickets t 
                LEFT JOIN statuses s ON t.status_id = s.id 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE t.id = ?";
        $stmt = $this->executeQuery($sql, [$id]);
        return $stmt->fetch();
    }

    public function getAllTickets()
    {
        $sql = "SELECT t.*, s.name as status_name, u.username 
                FROM tickets t 
                LEFT JOIN statuses s ON t.status_id = s.id 
                LEFT JOIN users u ON t.user_id = u.id 
                ORDER BY t.created_at DESC";
        $stmt = $this->executeQuery($sql);
        return $stmt->fetchAll();
    }

    public function update($id, $data)
    {
        $allowedFields = ['status_id', 'admin_response'];
        $setParts = [];
        $params = [];

        foreach ($allowedFields as $field) {
            if (isset($data[$field])) {
                $setParts[] = "$field = ?";
                $params[] = $data[$field];
            }
        }

        if (empty($setParts)) {
            return false;
        }

        $sql = "UPDATE tickets SET " . implode(', ', $setParts) . " WHERE id = ?";
        $params[] = $id;

        $stmt = $this->executeQuery($sql, $params);
        return $stmt->rowCount();
    }

    public function getAllTicketsWithFilters($filters = [])
    {
        $sql = "SELECT t.*, s.name as status_name, u.username 
                FROM tickets t 
                LEFT JOIN statuses s ON t.status_id = s.id 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE 1=1";
        
        $params = [];

        // Фильтр по статусу
        if (isset($filters['status_id']) && $filters['status_id']) {
            $sql .= " AND t.status_id = ?";
            $params[] = $filters['status_id'];
        }

        // Фильтр по имени пользователя
        if (isset($filters['username']) && $filters['username']) {
            $sql .= " AND u.username LIKE ?";
            $params[] = '%' . $filters['username'] . '%';
        }

        // Сортировка
        $sql .= " ORDER BY t.created_at DESC";

        $stmt = $this->executeQuery($sql, $params);
        return $stmt->fetchAll();
    }

    public function findByUserIdWithSorting($userId, $sortField = 'created_at', $sortOrder = 'DESC')
    {
        // Разрешенные поля для сортировки
        $allowedFields = ['id', 'title', 'status_name', 'created_at', 'updated_at'];
        $allowedOrders = ['ASC', 'DESC'];
        
        // Проверяем и безопасно подставляем значения
        $sortField = in_array($sortField, $allowedFields) ? $sortField : 'created_at';
        $sortOrder = in_array($sortOrder, $allowedOrders) ? $sortOrder : 'DESC';
        
        // Особые случаи для полей из JOIN
        if ($sortField === 'status_name') {
            $sortField = 's.name';
        } else {
            $sortField = 't.' . $sortField;
        }
        
        $sql = "SELECT t.*, s.name as status_name 
                FROM tickets t 
                LEFT JOIN statuses s ON t.status_id = s.id 
                WHERE t.user_id = ? 
                ORDER BY $sortField $sortOrder";
                
        $stmt = $this->executeQuery($sql, [$userId]);
        return $stmt->fetchAll();
    }

    public function getAllTicketsWithSorting($filters = [], $sortField = 'created_at', $sortOrder = 'DESC')
    {
        // Разрешенные поля для сортировки
        $allowedFields = ['id', 'title', 'username', 'status_name', 'created_at', 'updated_at'];
        $allowedOrders = ['ASC', 'DESC'];
        
        // Проверяем и безопасно подставляем значения
        $sortField = in_array($sortField, $allowedFields) ? $sortField : 'created_at';
        $sortOrder = in_array($sortOrder, $allowedOrders) ? $sortOrder : 'DESC';
        
        // Особые случаи для полей из JOIN
        if ($sortField === 'status_name') {
            $sortField = 's.name';
        } else if ($sortField === 'username') {
            $sortField = 'u.username';
        } else {
            $sortField = 't.' . $sortField;
        }
        
        $sql = "SELECT t.*, s.name as status_name, u.username 
                FROM tickets t 
                LEFT JOIN statuses s ON t.status_id = s.id 
                LEFT JOIN users u ON t.user_id = u.id 
                WHERE 1=1";
        
        $params = [];

        // Фильтр по статусу
        if (isset($filters['status_id']) && $filters['status_id']) {
            $sql .= " AND t.status_id = ?";
            $params[] = $filters['status_id'];
        }

        // Фильтр по имени пользователя
        if (isset($filters['username']) && $filters['username']) {
            $sql .= " AND u.username LIKE ?";
            $params[] = '%' . $filters['username'] . '%';
        }

        // Сортировка
        $sql .= " ORDER BY $sortField $sortOrder";

        $stmt = $this->executeQuery($sql, $params);
        return $stmt->fetchAll();
    }
}