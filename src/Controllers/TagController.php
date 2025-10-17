<?php

namespace App\Controllers;

use App\Core\AuthMiddleware;
use App\Models\Tag;

class TagController
{
    private $tagModel;

    public function __construct()
    {
        $this->tagModel = new Tag();
    }

    public function getAll()
    {
        AuthMiddleware::checkAdmin();
        $tags = $this->tagModel->getAll();
        echo json_encode(['status' => 'success', 'tags' => $tags]);
    }

    public function create()
    {
        AuthMiddleware::checkAdmin();
        
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['name'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Tag name is required']);
            return;
        }

        $color = $data['color'] ?? '#007bff';
        $tagId = $this->tagModel->create($data['name'], $color);
        
        echo json_encode(['status' => 'success', 'tag_id' => $tagId]);
    }

    public function update($id)
    {
        AuthMiddleware::checkAdmin();
        
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['name']) || !isset($data['color'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Name and color are required']);
            return;
        }

        $this->tagModel->update($id, $data['name'], $data['color']);
        echo json_encode(['status' => 'success', 'message' => 'Tag updated successfully']);
    }

    public function delete($id)
    {
        AuthMiddleware::checkAdmin();
        $this->tagModel->delete($id);
        echo json_encode(['status' => 'success', 'message' => 'Tag deleted successfully']);
    }
}