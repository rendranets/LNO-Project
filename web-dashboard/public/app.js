function handoverApp() {
    return {
        filterDate: new Date().toISOString().split('T')[0],
        filterShift: 'ALL',
        handovers: [],
        modalOpen: false,
        editingId: null,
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

        setToday() {
            this.filterDate = new Date().toISOString().split('T')[0];
            this.loadHandovers();
        },

        setTomorrow() {
            const d = new Date();
            d.setDate(d.getDate() + 1);
            this.filterDate = d.toISOString().split('T')[0];
            this.loadHandovers();
        },

        async loadHandovers() {
            try {
                const res = await fetch(`/api/handovers?date=${this.filterDate}`);
                const data = await res.json();
                this.handovers = data.data || [];
            } catch (err) {
                console.error('Failed to load handovers:', err);
                this.handovers = [];
            }
        },

        get filteredHandovers() {
            if (this.filterShift === 'ALL') return this.handovers;
            return this.handovers.filter(i => i.shift === this.filterShift);
        },

        get stats() {
            return {
                total: this.filteredHandovers.length,
                done: this.filteredHandovers.filter(i => i.status === 'done').length,
                progress: this.filteredHandovers.filter(i => i.status === 'onprogress').length,
                pending: this.filteredHandovers.filter(i => i.status === 'pending').length
            };
        },

        openModal(item = null) {
            if (item) {
                this.editingId = item.id;
                this.form = {
                    handover_date: item.handover_date.split('T')[0],
                    category: item.category,
                    name: item.name,
                    sop_mop_link: item.sop_mop_link || '',
                    activity_link: item.activity_link || '',
                    environment: item.environment || 'Production',
                    pic_phone: item.pic_phone,
                    teams_link: item.teams_link || 'https://bbri.id/Deployment1',
                    shift: item.shift,
                    status: item.status,
                    description: item.description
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
                    const data = await res.json();
                    alert('Error: ' + (data.error || 'Failed to save handover'));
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
            if (!confirm('Are you sure you want to delete this handover entry?')) return;
            try {
                await fetch(`/api/handovers/${id}`, { method: 'DELETE' });
                this.loadHandovers();
            } catch (err) {
                alert('Delete failed: ' + err.message);
            }
        }
    };
}
