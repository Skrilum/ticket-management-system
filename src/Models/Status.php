<?php

namespace App\Models;

use App\Core\Model;

class Status extends Model
{
    public function getAll()
    {
        $sql = "SELECT * FROM statuses ORDER BY id";
        $stmt = $this->executeQuery($sql);
        return $stmt->fetchAll();
    }

    public function findById($id)
    {
        $sql = "SELECT * FROM statuses WHERE id = ?";
        $stmt = $this->executeQuery($sql, [$id]);
        return $stmt->fetch();
    }

    public function create($name)
    {
        $sql = "INSERT INTO statuses (name) VALUES (?)";
        $this->executeQuery($sql, [$name]);
        return $this->db->lastInsertId();
    }

    public function update($id, $name)
    {
        $sql = "UPDATE statuses SET name = ? WHERE id = ?";
        $this->executeQuery($sql, [$name, $id]);
    }

    public function delete($id)
    {
        $sql = "DELETE FROM statuses WHERE id = ?";
        $this->executeQuery($sql, [$id]);
    }

    public function isUsed($id)
    {
        $sql = "SELECT COUNT(*) as count FROM tickets WHERE status_id = ?";
        $stmt = $this->executeQuery($sql, [$id]);
        $result = $stmt->fetch();
        return $result['count'] > 0;
    }
}