function handoverApp() {
    return {
        dateMode: 'all', // 'all', 'single', or 'range'
        filterDate: new Date().toISOString().split('T')[0],
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0],
        filterShift: 'ALL',
        filterStatus: 'ALL',
        searchQuery: '',
        handovers: [],
        modalOpen: false,
        editingId: null,

        // Pagination State
        currentPage: 1,
        pageSize: 5,

        form: {
            handover_date: '',
            category: 'Deployment',
            name: '',
            sop_mop_link: '',
            activity_link: '',
            environment: 'Production',
            pic_phone: '',
            teams_link: 'https://bbri.id/Deployment1',
            shift: 'Shift 1',
            status: 'pending',
            description: ''
        },

        init() {
            this.loadHandovers();
        },

        setAllDates() {
            this.dateMode = 'all';
            this.currentPage = 1;
            this.loadHandovers();
        },

        setToday() {
            this.dateMode = 'single';
            this.filterDate = new Date().toISOString().split('T')[0];
            this.currentPage = 1;
            this.loadHandovers();
        },

        setTomorrow() {
            this.dateMode = 'single';
            const d = new Date();
            d.setDate(d.getDate() + 1);
            this.filterDate = d.toISOString().split('T')[0];
            this.currentPage = 1;
            this.loadHandovers();
        },

        setNext7Days() {
            this.dateMode = 'range';
            const today = new Date();
            const next7 = new Date();
            next7.setDate(today.getDate() + 6);
            this.startDate = today.toISOString().split('T')[0];
            this.endDate = next7.toISOString().split('T')[0];
            this.currentPage = 1;
            this.loadHandovers();
        },

        async loadHandovers() {
            try {
                let url = '/api/handovers';
                if (this.dateMode === 'range') {
                    url += `?startDate=${this.startDate}&endDate=${this.endDate}`;
                } else if (this.dateMode === 'single') {
                    url += `?date=${this.filterDate}`;
                }

                const res = await fetch(url);
                const isJson = res.headers.get('content-type')?.includes('application/json');
                if (res.ok && isJson) {
                    const data = await res.json();
                    this.handovers = data.data || [];
                } else {
                    console.error('Failed to load handovers:', res.status);
                    this.handovers = [];
                }
            } catch (err) {
                console.error('Failed to load handovers:', err);
                this.handovers = [];
            }
        },

        get baseHandovers() {
            if (this.filterShift === 'ALL') return this.handovers;
            return this.handovers.filter(i => i.shift === this.filterShift);
        },

        get filteredHandovers() {
            let result = this.baseHandovers;
            if (this.filterStatus !== 'ALL') {
                result = result.filter(i => i.status === this.filterStatus);
            }
            if (this.searchQuery && this.searchQuery.trim() !== '') {
                const q = this.searchQuery.toLowerCase().trim();
                result = result.filter(i => 
                    (i.name && i.name.toLowerCase().includes(q)) ||
                    (i.category && i.category.toLowerCase().includes(q)) ||
                    (i.pic_phone && i.pic_phone.toLowerCase().includes(q)) ||
                    (i.description && i.description.toLowerCase().includes(q))
                );
            }
            return result;
        },

        setStatusFilter(status) {
            if (this.filterStatus === status) {
                this.filterStatus = 'ALL';
            } else {
                this.filterStatus = status;
            }
            this.currentPage = 1;
        },

        // Pagination Computed Properties
        get totalPages() {
            if (this.pageSize === 'ALL') return 1;
            const size = parseInt(this.pageSize) || 5;
            return Math.ceil(this.filteredHandovers.length / size) || 1;
        },

        get paginatedHandovers() {
            if (this.pageSize === 'ALL') return this.filteredHandovers;
            const size = parseInt(this.pageSize) || 5;
            const start = (this.currentPage - 1) * size;
            return this.filteredHandovers.slice(start, start + size);
        },

        get paginationInfo() {
            const total = this.filteredHandovers.length;
            if (total === 0) return 'Showing 0 entries';
            if (this.pageSize === 'ALL') return `Showing all ${total} entries`;
            const size = parseInt(this.pageSize) || 5;
            const start = (this.currentPage - 1) * size + 1;
            const end = Math.min(this.currentPage * size, total);
            return `Showing ${start} to ${end} of ${total} entries`;
        },

        get visiblePageNumbers() {
            const total = this.totalPages;
            const current = this.currentPage;
            if (total <= 7) {
                return Array.from({ length: total }, (_, i) => i + 1);
            }
            let start = Math.max(1, current - 2);
            let end = Math.min(total, current + 2);
            if (current <= 3) {
                end = 5;
            } else if (current >= total - 2) {
                start = total - 4;
            }
            const pages = [];
            for (let i = start; i <= end; i++) {
                pages.push(i);
            }
            return pages;
        },

        prevPage() {
            if (this.currentPage > 1) {
                this.currentPage--;
            }
        },

        nextPage() {
            if (this.currentPage < this.totalPages) {
                this.currentPage++;
            }
        },

        goToPage(page) {
            this.currentPage = page;
        },

        get stats() {
            const base = this.baseHandovers;
            return {
                total: base.length,
                done: base.filter(i => i.status === 'done').length,
                progress: base.filter(i => i.status === 'onprogress').length,
                pending: base.filter(i => i.status === 'pending').length
            };
        },

        openModal(item = null) {
            if (item) {
                this.editingId = item.id;
                this.form = {
                    handover_date: item.handover_date ? item.handover_date.split('T')[0] : this.filterDate,
                    category: item.category || 'Deployment',
                    name: item.name || '',
                    sop_mop_link: item.sop_mop_link || '',
                    activity_link: item.activity_link || '',
                    environment: item.environment || 'Production',
                    pic_phone: item.pic_phone || '',
                    teams_link: item.teams_link || 'https://bbri.id/Deployment1',
                    shift: item.shift || 'Shift 1',
                    status: item.status || 'pending',
                    description: item.description || ''
                };
            } else {
                this.editingId = null;
                this.form = {
                    handover_date: this.filterDate,
                    category: 'Deployment',
                    name: '',
                    sop_mop_link: '',
                    activity_link: '',
                    environment: 'Production',
                    pic_phone: '',
                    teams_link: 'https://bbri.id/Deployment1',
                    shift: 'Shift 1',
                    status: 'pending',
                    description: ''
                };
            }
            this.modalOpen = true;
        },

        editHandover(item) {
            this.openModal(item);
        },

        async saveHandover() {
            const method = this.editingId ? 'PUT' : 'POST';
            const url = this.editingId ? `/api/handovers/${this.editingId}` : '/api/handovers';

            try {
                const res = await fetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(this.form)
                });

                if (res.ok) {
                    this.modalOpen = false;
                    this.loadHandovers();
                } else {
                    const isJson = res.headers.get('content-type')?.includes('application/json');
                    const data = isJson ? await res.json() : null;
                    alert('Error (' + res.status + '): ' + (data?.error || data?.message || 'Server returned invalid response'));
                }
            } catch (err) {
                alert('Save failed: ' + err.message);
            }
        },

        async updateStatus(id, newStatus) {
            try {
                await fetch(`/api/handovers/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: newStatus })
                });
                this.loadHandovers();
            } catch (err) {
                alert('Status update failed: ' + err.message);
            }
        },

        async deleteItem(id) {
            if (!confirm(`Are you sure you want to remove handover entry #${id}?`)) return;
            try {
                const res = await fetch(`/api/handovers/${id}`, { method: 'DELETE' });
                if (res.ok) {
                    this.loadHandovers();
                } else {
                    alert('Remove failed with status code: ' + res.status);
                }
            } catch (err) {
                alert('Remove failed: ' + err.message);
            }
        }
    };
}
