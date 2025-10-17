class AdminPanel {
    constructor() {
        this.currentAdmin = null;
        this.tickets = [];
        this.tags = [];
        this.statuses = [];
        this.currentEditingTicketId = null;
        this.sortField = 'created_at';
        this.sortOrder = 'DESC';
        this.init();
    }

    init() {
        this.checkAdminAuth();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Форма входа админа
        $('#admin-login-form').on('submit', (e) => this.adminLogin(e));
        $('#admin-logout').on('click', (e) => this.adminLogout(e));
        
        // Фильтры
        $('#apply-filters').on('click', () => this.loadTickets());
        $('#status-filter, #user-filter, #tag-filter').on('change', () => this.loadTickets());
        
        // Управление тегами
        $('#manage-tags-btn').on('click', () => this.showManageTagsModal());
        $('#add-tag-btn').on('click', () => this.showTagForm());
        $('#tag-form').on('submit', (e) => this.saveTag(e));
        $('#cancel-tag-btn').on('click', () => this.hideTagForm());
        
        // Управление статусами
        $('#manage-statuses-btn').on('click', () => this.showManageStatusesModal());
        $('#add-status-btn').on('click', () => this.showStatusForm());
        $('#status-form').on('submit', (e) => this.saveStatus(e));
        $('#cancel-status-btn').on('click', () => this.hideStatusForm());
        
        // Сохранение изменений тикета
        $('#save-ticket-changes').on('click', () => this.saveTicketChanges());
        
        // Сортировка
        this.setupSorting();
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

    checkAdminAuth() {
        const adminData = sessionStorage.getItem('adminUser');
        if (adminData) {
            this.currentAdmin = JSON.parse(adminData);
            if (this.currentAdmin.role === 'admin') {
                this.showAdminDashboard();
                this.loadInitialData();
            } else {
                this.showAdminLogin();
            }
        } else {
            this.showAdminLogin();
        }
    }

    showAdminLogin() {
        $('#admin-login-page').removeClass('hidden');
        $('#admin-dashboard').addClass('hidden');
    }

    showAdminDashboard() {
        $('#admin-login-page').addClass('hidden');
        $('#admin-dashboard').removeClass('hidden');
        $('#admin-info').text(`Админ: ${this.currentAdmin.username}`);
        this.updateSortIndicators();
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
            console.error('Admin API Error:', error);
            const message = error.responseJSON?.message || 'Произошла ошибка';
            this.showNotification('Ошибка', message, 'error');
            
            // Если ошибка авторизации, разлогиниваем
            if (error.status === 401 || error.status === 403) {
                this.adminLogout();
            }
            
            throw error;
        }
    }

    async adminLogin(e) {
        e.preventDefault();
        
        const username = $('#admin-username').val();
        const password = $('#admin-password').val();

        try {
            const response = await this.apiRequest('/login', {
                method: 'POST',
                data: { username, password }
            });

            if (response.status === 'success' && response.user.role === 'admin') {
                this.currentAdmin = response.user;
                sessionStorage.setItem('adminUser', JSON.stringify(this.currentAdmin));
                this.showAdminDashboard();
                this.loadInitialData();
                this.showNotification('Успех', 'Вход в панель администратора выполнен', 'success');
                $('#admin-login-form')[0].reset();
            } else {
                this.showNotification('Ошибка', 'Доступ только для администраторов', 'error');
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async adminLogout() {
        try {
            await this.apiRequest('/logout', { method: 'POST' });
        } catch (error) {
            // Игнорируем ошибки при logout
        } finally {
            sessionStorage.removeItem('adminUser');
            this.currentAdmin = null;
            this.showAdminLogin();
        }
    }

    async loadInitialData() {
        await Promise.all([
            this.loadTickets(),
            this.loadTags(),
            this.loadStatuses()
        ]);
        this.populateTagFilter();
    }

    async loadTickets() {
        try {
            const filters = this.getCurrentFilters();
            let url = '/admin/tickets';
            
            // Добавляем параметры сортировки
            const params = new URLSearchParams();
            if (filters.status_id) params.append('status_id', filters.status_id);
            if (filters.username) params.append('username', filters.username);
            params.append('sort', this.sortField);
            params.append('order', this.sortOrder);
            
            if (params.toString()) {
                url += '?' + params.toString();
            }

            const response = await this.apiRequest(url);
            if (response.status === 'success') {
                this.tickets = response.tickets;
                this.renderTickets();
                this.updateSortIndicators();
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    getCurrentFilters() {
        return {
            status_id: $('#status-filter').val(),
            username: $('#user-filter').val() || null
        };
    }

    async loadTags() {
        try {
            const response = await this.apiRequest('/admin/tags');
            if (response.status === 'success') {
                this.tags = response.tags;
                this.renderTagsList();
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async loadStatuses() {
        try {
            const response = await this.apiRequest('/admin/statuses');
            if (response.status === 'success') {
                this.statuses = response.statuses;
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    populateTagFilter() {
        const tagFilter = $('#tag-filter');
        tagFilter.empty().append('<option value="">Все теги</option>');
        
        this.tags.forEach(tag => {
            tagFilter.append(`<option value="${tag.id}">${tag.name}</option>`);
        });
    }

    renderTickets() {
        const tbody = $('#admin-tickets-table-body');
        tbody.empty();

        if (this.tickets.length === 0) {
            tbody.append(`
                <tr>
                    <td colspan="8" class="text-center py-4">
                        <i class="bi bi-inbox display-4 text-muted d-block mb-2"></i>
                        <span class="text-muted">Обращения не найдены</span>
                    </td>
                </tr>
            `);
            return;
        }

        this.tickets.forEach(ticket => {
            const statusClass = this.getStatusClass(ticket.status_name);
            const tagsHtml = ticket.tags ? ticket.tags.map(tag => 
                `<span class="badge bg-secondary me-1">${tag.name}</span>`
            ).join('') : '';

            const row = `
                <tr>
                    <td>${ticket.id}</td>
                    <td>${this.escapeHtml(ticket.title)}</td>
                    <td>${this.escapeHtml(ticket.username)}</td>
                    <td><span class="badge ${statusClass} status-badge">${ticket.status_name}</span></td>
                    <td>${tagsHtml}</td>
                    <td>${this.formatDate(ticket.created_at)}</td>
                    <td>${this.formatDate(ticket.updated_at)}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary edit-ticket-btn" 
                                data-id="${ticket.id}" title="Редактировать">
                            <i class="bi bi-pencil"></i>
                        </button>
                    </td>
                </tr>
            `;
            tbody.append(row);
        });

        // Обработчики для кнопок редактирования
        $('.edit-ticket-btn').on('click', (e) => {
            const ticketId = $(e.currentTarget).data('id');
            this.editTicket(ticketId);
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

    async editTicket(ticketId) {
        try {
            const response = await this.apiRequest(`/admin/tickets/${ticketId}`);
            if (response.status === 'success') {
                this.showEditTicketModal(response);
            }
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    showEditTicketModal(data) {
        const ticket = data.ticket;
        this.currentEditingTicketId = ticket.id;

        $('#edit-ticket-id').text(ticket.id);
        $('#edit-ticket-user').text(ticket.username);
        $('#edit-ticket-title').text(ticket.title);
        $('#edit-ticket-description').text(ticket.description);
        $('#edit-ticket-status').val(ticket.status_id);
        $('#edit-ticket-response').val(ticket.admin_response || '');

        // Заполняем теги
        const tagsSelect = $('#edit-ticket-tags');
        tagsSelect.empty();
        
        this.tags.forEach(tag => {
            const isSelected = data.tags.some(t => t.id === tag.id);
            tagsSelect.append(`
                <option value="${tag.id}" ${isSelected ? 'selected' : ''}>${tag.name}</option>
            `);
        });

        $('#edit-ticket-modal').modal('show');
    }

    async saveTicketChanges() {
        const statusId = $('#edit-ticket-status').val();
        const adminResponse = $('#edit-ticket-response').val();
        const selectedTags = $('#edit-ticket-tags').val() || [];

        const updateData = {
            status_id: parseInt(statusId),
            admin_response: adminResponse,
            tags: selectedTags.map(id => parseInt(id))
        };

        try {
            await this.apiRequest(`/admin/tickets/${this.currentEditingTicketId}`, {
                method: 'PUT',
                data: updateData
            });

            $('#edit-ticket-modal').modal('hide');
            this.loadTickets();
            this.showNotification('Успех', 'Изменения сохранены', 'success');
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async showManageTagsModal() {
        await this.loadTags();
        $('#manage-tags-modal').modal('show');
    }

    renderTagsList() {
        const tagsList = $('#tags-list');
        tagsList.empty();

        if (this.tags.length === 0) {
            tagsList.append('<p class="text-muted">Теги не добавлены</p>');
            return;
        }

        this.tags.forEach(tag => {
            const tagHtml = `
                <div class="d-flex justify-content-between align-items-center p-2 border-bottom">
                    <div>
                        <span class="badge me-2" style="background-color: ${tag.color}">${tag.name}</span>
                        <small class="text-muted">${tag.color}</small>
                    </div>
                    <div>
                        <button class="btn btn-sm btn-outline-primary me-1 edit-tag-btn" data-id="${tag.id}">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger delete-tag-btn" data-id="${tag.id}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            `;
            tagsList.append(tagHtml);
        });

        // Обработчики для кнопок тегов
        $('.edit-tag-btn').on('click', (e) => {
            const tagId = $(e.currentTarget).data('id');
            this.editTag(tagId);
        });

        $('.delete-tag-btn').on('click', (e) => {
            const tagId = $(e.currentTarget).data('id');
            this.deleteTag(tagId);
        });
    }

    showTagForm(tag = null) {
        $('#tag-form-title').text(tag ? 'Редактирование тега' : 'Добавление тега');
        $('#edit-tag-id').val(tag ? tag.id : '');
        $('#tag-name').val(tag ? tag.name : '');
        $('#tag-color').val(tag ? tag.color : '#007bff');
        $('#tag-form-container').removeClass('hidden');
    }

    hideTagForm() {
        $('#tag-form-container').addClass('hidden');
        $('#tag-form')[0].reset();
    }

    async saveTag(e) {
        e.preventDefault();
        
        const tagId = $('#edit-tag-id').val();
        const name = $('#tag-name').val();
        const color = $('#tag-color').val();

        try {
            if (tagId) {
                // Редактирование
                await this.apiRequest(`/admin/tags/${tagId}`, {
                    method: 'PUT',
                    data: { name, color }
                });
            } else {
                // Создание
                await this.apiRequest('/admin/tags', {
                    method: 'POST',
                    data: { name, color }
                });
            }

            this.hideTagForm();
            await this.loadTags();
            this.populateTagFilter();
            this.showNotification('Успех', 'Тег сохранен', 'success');
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    editTag(tagId) {
        const tag = this.tags.find(t => t.id == tagId);
        if (tag) {
            this.showTagForm(tag);
        }
    }

    async deleteTag(tagId) {
        if (!confirm('Вы уверены, что хотите удалить этот тег?')) return;

        try {
            await this.apiRequest(`/admin/tags/${tagId}`, {
                method: 'DELETE'
            });

            await this.loadTags();
            this.populateTagFilter();
            this.showNotification('Успех', 'Тег удален', 'success');
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    async showManageStatusesModal() {
        await this.loadStatuses();
        this.renderStatusesList();
        $('#manage-statuses-modal').modal('show');
    }

    renderStatusesList() {
        const statusesList = $('#statuses-list');
        statusesList.empty();

        if (this.statuses.length === 0) {
            statusesList.append('<p class="text-muted">Статусы не добавлены</p>');
            return;
        }

        this.statuses.forEach(status => {
            const statusHtml = `
                <div class="d-flex justify-content-between align-items-center p-2 border-bottom">
                    <div>
                        <span class="badge bg-secondary me-2">${status.name}</span>
                        <small class="text-muted">ID: ${status.id}</small>
                    </div>
                    <div>
                        <button class="btn btn-sm btn-outline-primary me-1 edit-status-btn" data-id="${status.id}">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger delete-status-btn" data-id="${status.id}">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            `;
            statusesList.append(statusHtml);
        });

        // Обработчики для кнопок статусов
        $('.edit-status-btn').on('click', (e) => {
            const statusId = $(e.currentTarget).data('id');
            this.editStatus(statusId);
        });

        $('.delete-status-btn').on('click', (e) => {
            const statusId = $(e.currentTarget).data('id');
            this.deleteStatus(statusId);
        });
    }

    showStatusForm(status = null) {
        $('#status-form-title').text(status ? 'Редактирование статуса' : 'Добавление статуса');
        $('#edit-status-id').val(status ? status.id : '');
        $('#status-name').val(status ? status.name : '');
        $('#status-form-container').removeClass('hidden');
    }

    hideStatusForm() {
        $('#status-form-container').addClass('hidden');
        $('#status-form')[0].reset();
    }

    async saveStatus(e) {
        e.preventDefault();
        
        const statusId = $('#edit-status-id').val();
        const name = $('#status-name').val();

        try {
            if (statusId) {
                // Редактирование
                await this.apiRequest(`/admin/statuses/${statusId}`, {
                    method: 'PUT',
                    data: { name }
                });
            } else {
                // Создание
                await this.apiRequest('/admin/statuses', {
                    method: 'POST',
                    data: { name }
                });
            }

            this.hideStatusForm();
            await this.loadStatuses();
            this.renderStatusesList();
            this.showNotification('Успех', 'Статус сохранен', 'success');
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    editStatus(statusId) {
        const status = this.statuses.find(s => s.id == statusId);
        if (status) {
            this.showStatusForm(status);
        }
    }

    async deleteStatus(statusId) {
        if (!confirm('Вы уверены, что хотите удалить этот статус?')) return;

        try {
            await this.apiRequest(`/admin/statuses/${statusId}`, {
                method: 'DELETE'
            });

            await this.loadStatuses();
            this.renderStatusesList();
            this.showNotification('Успех', 'Статус удален', 'success');
        } catch (error) {
            // Ошибка уже обработана в apiRequest
        }
    }

    showNotification(title, message, type = 'info') {
        const toast = new bootstrap.Toast(document.getElementById('admin-toast'));
        $('#admin-toast-title').text(title);
        $('#admin-toast-message').text(message);
        
        const toastHeader = $('#admin-toast .toast-header');
        toastHeader.removeClass('bg-success bg-danger bg-warning bg-info');
        
        switch(type) {
            case 'success': toastHeader.addClass('bg-success text-white'); break;
            case 'error': toastHeader.addClass('bg-danger text-white'); break;
            case 'warning': toastHeader.addClass('bg-warning'); break;
            default: toastHeader.addClass('bg-info text-white');
        }
        
        toast.show();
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

// Инициализация админ-панели
$(document).ready(() => {
    window.adminPanel = new AdminPanel();
});