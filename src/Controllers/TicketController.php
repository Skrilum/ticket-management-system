<?php

namespace App\Controllers;

use App\Core\AuthMiddleware;
use App\Models\Ticket;

class TicketController
{
    private $ticketModel;

    public function __construct()
    {
        $this->ticketModel = new Ticket();
    }

    public function create()
    {
        $session = AuthMiddleware::checkAuth();
        
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['title']) || !isset($data['description'])) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'message' => 'Title and description are required']);
            return;
        }

        $ticketId = $this->ticketModel->create($data['title'], $data['description'], $session['user_id']);
        
        echo json_encode([
            'status' => 'success', 
            'message' => 'Ticket created successfully',
            'ticket_id' => $ticketId
        ]);
    }

    public function getMyTickets()
    {
        $session = AuthMiddleware::checkAuth();
        
        // Получаем параметры сортировки
        $sortField = $_GET['sort'] ?? 'created_at';
        $sortOrder = $_GET['order'] ?? 'DESC';
        
        $tickets = $this->ticketModel->findByUserIdWithSorting(
            $session['user_id'], 
            $sortField, 
            $sortOrder
        );
        
        echo json_encode([
            'status' => 'success', 
            'tickets' => $tickets,
            'sort' => [
                'field' => $sortField,
                'order' => $sortOrder
            ]
        ]);
    }

    public function getTicket($id)
    {
        $session = AuthMiddleware::checkAuth();
        
        $ticket = $this->ticketModel->findById($id);
        
        if (!$ticket) {
            http_response_code(404);
            echo json_encode(['status' => 'error', 'message' => 'Ticket not found']);
            return;
        }

        // Проверяем, что тикет принадлежит пользователю (или пользователь - админ)
        if ($ticket['user_id'] != $session['user_id'] && $session['role'] !== 'admin') {
            http_response_code(403);
            echo json_encode(['status' => 'error', 'message' => 'Access denied']);
            return;
        }

        echo json_encode([
            'status' => 'success', 
            'ticket' => $ticket
        ]);
    }
}