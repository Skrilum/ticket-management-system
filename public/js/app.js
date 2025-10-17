class ClientTracker {
    constructor() {
        this.currentUser = null;
        this.sortField = 'created_at';
        this.sortOrder = 'DESC';
        this.init();
    }

    init() {
        this.checkAuth();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Формы авторизации
        $('#login-form').on('submit', (e) => this.login(e));
        $('#register-form').on('submit', (e) => this.register(e));
        $('#logout-link').on('click', (e) => this.logout(e));
        
        // Переключение между формами
        $('#show-register').on('click', () => this.showRegisterPage());
        $('#show-login').on('click', () => this.showLoginPage());
        
        // Тикеты
        $('#create-ticket-btn').on('click', () => this.showCreateTicketModal());
        $('#create-ticket-submit').on('click', () => this.createTicket());
        
        // Сортировка
        this.setupSorting();
    }

    checkAuth() {
        const userData = sessionStorage.getItem('currentUser');
        if (userData) {
            this.currentUser = JSON.parse(userData);
            this.showDashboard();
            this.updateUserInfo();
        } else {
            this.showLoginPage();
        }
    }

    showLoginPage() {
        $('#login-page').removeClass('hidden');
        $('#register-page').addClass('hidden');
        $('#dashboard-page').addClass('hidden');
        $('#user-info').text('');
    }

    showRegisterPage() {
        $('#login-page').addClass('hidden');
        $('#register-page').removeClass('hidden');
        $('#dashboard-page').addClass('hidden');
    }

    showDashboard() {
        $('#login-page').addClass('hidden');
        $('#register-page').addClass('hidden');
        $('#dashboard-page').removeClass('hidden');
        this.loadTickets();
        this.updateSortIndicators();
    }

    updateUserInfo() {
        if (this.currentUser) {
            $('#user-info').text(`Привет, ${this.currentUser.username}`);
        }
    }

    showNotification(title, message, type = 'info') {
        const toast = new bootstrap.Toast(document.getElementById('liveToast'));
        $('#toast-title').text(title);
        $('#toast-message').text(message);
        
        const toastHeader = $('#liveToast .toast-header');
        toastHeader.removeClass('bg-success bg-danger bg-warning bg-info');
        
        switch(type) {
            case 'success': toastHeader.addClass('bg-success text-white'); break;
            case 'error': toastHeader.addClass('bg-danger text-white'); break;
            case 'warning': toastHeader.addClass('bg-warning'); break;
            default: toastHeader.addClass('bg-info text-white');
        }
        
        toast.show();
    }

    setupSorting() {
    $('.sortable').on('click', (e) => {
        const field = $(e.currentTarget).data('field');
        this.handleSort(field);
    });
}

    handleSort(field) {
        // Если кликаем на то же поле - меняем порядок
        if (this.sortField === field) {
            this.sortOrder = this.sortOrder === 'ASC' ? 'DESC' : 'ASC';
        } else {
            // Если кликаем на новое поле - ставим его и порядок по умолчанию
            this.sortField = field;
            this.sortOrder = 'DESC';
        }
        
        this.loadTickets();
        this.updateSortIndicators();
    }

    updateSortIndicators() {
        // Убираем все индикаторы
        $('.sortable').removeClass('sort-asc sort-desc');
        
        // Добавляем индикатор для активного поля
        $(`.sortable[data-field="${this.sortField}"]`).addClass(`sort-${this.sortOrder.toLowerCase()}`);
    }

    async apiRequest(url, options = {}) {
    try {
        const response = await $.ajax({
            url: `api${url}`,
            type: options.method || 'GET',
            contentType: 'application/json',
            dataType: 'json',
            data: options.data ? JSON.stringify(options.data) : undefined
        });
        return response;
    } catch (error) {
        console.error('API Error Details:', {
            status: error.status,
            statusText: error.statusText,
            responseText: error.responseText,
            responseJSON: error.responseJSON
        });
        
        // Пытаемся извлечь сообщение об ошибке разными способами
        let message = 'Произошла ошибка';
        if (error.responseJSON && error.responseJSON.message) {
            message = error.responseJSON.message;
        } else if (error.responseText) {
            // Если ответ содержит HTML (как с Notice), покажем общую ошибку
            if (error.responseText.includes('<')) {
                message = 'Ошибка сервера: неверный формат ответа';
            } else {
                message = error.responseText;
            }
        }
        
        this.showNotification('Ошибка', message, 'error');
        throw error;
    }
}

    async login(e) {
        e.preventDefault();
        
        const username = $('#login-username').val();
        const password = $('#login-password').val();

        if (!username || !password) {
            this.showNotification('Ошибка', 'Заполните все поля', 'error');
            return;
        }

        try {
            const response = await this.apiRequest('/login', {
                method: 'POST',
                data: { username, password }
            });

            if (response.status === 'success') {
                this.currentUser = response.user;
                sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
                this.showDashboard();
                this.updateUserInfo();
                this.showNotification('Успех', 'Вход выполнен успешно', 'success');
                $('#login-form')[0].reset();
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async register(e) {
        e.preventDefault();
        
        const username = $('#register-username').val();
        const password = $('#register-password').val();

        if (!username || !password) {
            this.showNotification('Ошибка', 'Заполните все поля', 'error');
            return;
        }

        try {
            const response = await this.apiRequest('/register', {
                method: 'POST',
                data: { username, password }
            });

            if (response.status === 'success') {
                this.showNotification('Успех', 'Регистрация завершена. Теперь войдите.', 'success');
                this.showLoginPage();
                $('#register-form')[0].reset();
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async logout() {
        try {
            await this.apiRequest('/logout', { method: 'POST' });
        } catch (error) {
            // Игнорируем ошибки при logout
        } finally {
            sessionStorage.removeItem('currentUser');
            this.currentUser = null;
            this.showLoginPage();
            this.showNotification('Информация', 'Вы вышли из системы', 'info');
        }
    }

    showCreateTicketModal() {
        $('#create-ticket-modal').modal('show');
    }

    async createTicket() {
        const title = $('#ticket-title').val();
        const description = $('#ticket-description').val();

        if (!title || !description) {
            this.showNotification('Ошибка', 'Заполните все поля', 'error');
            return;
        }

        try {
            const response = await this.apiRequest('/tickets', {
                method: 'POST',
                data: { title, description }
            });

            if (response.status === 'success') {
                $('#create-ticket-modal').modal('hide');
                $('#create-ticket-form')[0].reset();
                this.loadTickets();
                this.showNotification('Успех', 'Обращение создано успешно', 'success');
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async loadTickets() {
        try {
            const response = await this.apiRequest(`/tickets?sort=${this.sortField}&order=${this.sortOrder}`, {
                method: 'GET'
            });

            if (response.status === 'success') {
                this.renderTickets(response.tickets);
                this.updateSortIndicators();
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    renderTickets(tickets) {
        const tbody = $('#tickets-table-body');
        tbody.empty();

        if (tickets.length === 0) {
            tbody.append(`
                <tr>
                    <td colspan="6" class="text-center py-4">
                        <i class="bi bi-inbox display-4 text-muted d-block mb-2"></i>
                        <span class="text-muted">У вас пока нет обращений</span>
                    </td>
                </tr>
            `);
            return;
        }

        tickets.forEach(ticket => {
            const statusClass = this.getStatusClass(ticket.status_name);
            const row = `
                <tr>
                    <td>${ticket.id}</td>
                    <td>${this.escapeHtml(ticket.title)}</td>
                    <td><span class="badge ${statusClass}">${this.escapeHtml(ticket.status_name)}</span></td>
                    <td>${this.formatDate(ticket.created_at)}</td>
                    <td>${this.formatDate(ticket.updated_at)}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary view-ticket-btn" 
                                data-id="${ticket.id}" title="Просмотр">
                            <i class="bi bi-eye"></i>
                        </button>
                    </td>
                </tr>
            `;
            tbody.append(row);
        });

        // Обработчики для кнопок просмотра
        $('.view-ticket-btn').on('click', (e) => {
            const ticketId = $(e.currentTarget).data('id');
            this.viewTicket(ticketId);
        });
    }

    getStatusClass(status) {
        const statusMap = {
            'ToDo': 'bg-secondary',
            'InProgress': 'bg-warning',
            'Ready For Review': 'bg-info',
            'Done': 'bg-success'
        };
        return statusMap[status] || 'bg-secondary';
    }

    async viewTicket(ticketId) {
        try {
            const response = await this.apiRequest(`/tickets/${ticketId}`, {
                method: 'GET'
            });

            if (response.status === 'success') {
                this.showTicketModal(response.ticket);
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    showTicketModal(ticket) {
        $('#view-ticket-id').text(ticket.id);
        $('#view-ticket-title').text(ticket.title);
        $('#view-ticket-description').text(ticket.description);
        
        const statusClass = this.getStatusClass(ticket.status_name);
        $('#view-ticket-status').html(`<span class="badge ${statusClass}">${ticket.status_name}</span>`);
        
        if (ticket.admin_response) {
            $('#view-ticket-response').text(ticket.admin_response);
        } else {
            $('#view-ticket-response').html('<em class="text-muted">Ожидайте ответа администратора...</em>');
        }

        $('#view-ticket-modal').modal('show');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('ru-RU');
    }
}

// Инициализация приложения при загрузке страницы
$(document).ready(() => {
    window.app = new ClientTracker();
});