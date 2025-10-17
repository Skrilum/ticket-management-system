<?php

namespace App\Controllers;

use App\Core\AuthMiddleware;
use App\Models\Ticket;
use App\Models\Tag;
use App\Models\Status;

class AdminController
{
    private $ticketModel;
    private $tagModel;
    private $statusModel;

    public function __construct()
    {
        $this->ticketModel = new Ticket();
        $this->tagModel = new Tag();
        $this->statusModel = new Status();
    }

    public function getAllTickets()
    {
        AuthMiddleware::checkAdmin();
        
        $filters = [
            'status_id' => $_GET['status_id'] ?? null,
            'username' => $_GET['username'] ?? null
        ];

        // Получаем параметры сортировки
        $sortField = $_GET['sort'] ?? 'created_at';
        $sortOrder = $_GET['order'] ?? 'DESC';

        $tickets = $this->ticketModel->getAllTicketsWithSorting($filters, $sortField, $sortOrder);
        echo json_encode(['status' => 'success', 'tickets' => $tickets]);
    }

    public function updateTicket($id)
    {
        AuthMiddleware::checkAdmin();

        $ticket = $this->ticketModel->findById($id);
        if (!$ticket) {
            http_response_code(404);
            echo json_encode(['status' => 'error', 'message' => 'Ticket not found']);
            return;
        }

        
        $data = json_decode(file_get_contents('php://input'), true);
        
        // Обновляем тикет
        if (isset($data['status_id']) || isset($data['admin_response'])) {
            $this->ticketModel->update($id, $data);
        }

        // Работа с тегами
        if (isset($data['tags'])) {
            $this->updateTicketTags($id, $data['tags']);
        }

        echo json_encode(['status' => 'success', 'message' => 'Ticket updated successfully']);
    }

    private function updateTicketTags($ticketId, $tags)
    {
        $this->tagModel->updateTicketTags($ticketId, $tags);
    }

    public function getTicketDetails($id)
    {
        AuthMiddleware::checkAdmin();
        
        $ticket = $this->ticketModel->findById($id);
        if (!$ticket) {
            http_response_code(404);
            echo json_encode(['status' => 'error', 'message' => 'Ticket not found']);
            return;
        }

        $tags = $this->tagModel->getByTicketId($id);
        $allTags = $this->tagModel->getAll();
        $statuses = $this->statusModel->getAll();

        echo json_encode([
            'status' => 'success',
            'ticket' => $ticket,
            'tags' => $tags,
            'all_tags' => $allTags,
            'statuses' => $statuses
        ]);
    }
}