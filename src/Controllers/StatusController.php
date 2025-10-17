<?php

namespace App\Controllers;

use App\Core\AuthMiddleware;
use App\Models\Status;

class StatusController
{
    private $statusModel;

    public function __construct()
    {
        $this->statusModel = new Status();
    }

    public function getAll()
    {
        AuthMiddleware::checkAdmin();
        $statuses = $this->statusModel->getAll();
        echo json_encode(['status' => 'success', 'statuses' => $statuses]);
    }

    public function create()
    {
        AuthMiddleware::checkAdmin();
        
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['name'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Status name is required']);
            return;
        }

        $statusId = $this->statusModel->create($data['name']);
        
        echo json_encode(['status' => 'success', 'status_id' => $statusId]);
    }

    public function update($id)
    {
        AuthMiddleware::checkAdmin();
        
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['name'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Status name is required']);
            return;
        }

        $this->statusModel->update($id, $data['name']);
        echo json_encode(['status' => 'success', 'message' => 'Status updated successfully']);
    }

    public function delete($id)
    {
        AuthMiddleware::checkAdmin();
        
        // Проверяем, не используется ли статус в тикетах
        if ($this->statusModel->isUsed($id)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Cannot delete status that is in use']);
            return;
        }

        $this->statusModel->delete($id);
        echo json_encode(['status' => 'success', 'message' => 'Status deleted successfully']);
    }
}