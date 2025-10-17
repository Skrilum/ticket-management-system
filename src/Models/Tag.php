<?php

namespace App\Models;

use App\Core\Model;

class Tag extends Model
{
    public function getAll()
    {
        $sql = "SELECT * FROM tags ORDER BY name";
        $stmt = $this->executeQuery($sql);
        return $stmt->fetchAll();
    }

    public function getByTicketId($ticketId)
    {
        $sql = "SELECT t.* FROM tags t 
                JOIN ticket_tags tt ON t.id = tt.tag_id 
                WHERE tt.ticket_id = ?";
        $stmt = $this->executeQuery($sql, [$ticketId]);
        return $stmt->fetchAll();
    }

    public function addToTicket($ticketId, $tagId)
    {
        $sql = "INSERT IGNORE INTO ticket_tags (ticket_id, tag_id) VALUES (?, ?)";
        $this->executeQuery($sql, [$ticketId, $tagId]);
    }

    public function removeFromTicket($ticketId, $tagId)
    {
        $sql = "DELETE FROM ticket_tags WHERE ticket_id = ? AND tag_id = ?";
        $this->executeQuery($sql, [$ticketId, $tagId]);
    }

    public function create($name, $color = '#007bff')
    {
        $sql = "INSERT INTO tags (name, color) VALUES (?, ?)";
        $this->executeQuery($sql, [$name, $color]);
        return $this->db->lastInsertId();
    }

    public function update($id, $name, $color)
    {
        $sql = "UPDATE tags SET name = ?, color = ? WHERE id = ?";
        $this->executeQuery($sql, [$name, $color, $id]);
    }

    public function updateTicketTags($ticketId, $tagIds)
    {
        // Удаляем все текущие теги тикета
        $sql = "DELETE FROM ticket_tags WHERE ticket_id = ?";
        $this->executeQuery($sql, [$ticketId]);

        // Добавляем новые теги
        foreach ($tagIds as $tagId) {
            $this->addToTicket($ticketId, $tagId);
        }
    }

    public function delete($id)
    {
        $sql = "DELETE FROM tags WHERE id = ?";
        $this->executeQuery($sql, [$id]);
    }
}