<?php

namespace App\Models;

use App\Core\Model;

class User extends Model
{
    public function findByUsername($username)
    {
        $sql = "SELECT * FROM users WHERE username = ?";
        $stmt = $this->executeQuery($sql, [$username]);
        return $stmt->fetch();
    }

    public function create($username, $password, $role = 'client')
    {
        $sql = "INSERT INTO users (username, password, role) VALUES (?, ?, ?)";
        $this->executeQuery($sql, [$username, password_hash($password, PASSWORD_DEFAULT), $role]);
        return $this->db->lastInsertId();
    }

    public function findById($id)
    {
        $sql = "SELECT id, username, role, created_at FROM users WHERE id = ?";
        $stmt = $this->executeQuery($sql, [$id]);
        return $stmt->fetch();
    }
}