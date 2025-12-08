import api from '../api';

export const entryService = {
    getAll: async () => {
        const response = await api.get('entries/');
        return response.data;
    },
    create: async (data) => {
        const response = await api.post('entries/', data, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    },
    delete: async (id) => {
        await api.delete(`entries/${id}/`);
    },
    assignDepot: async (id, depotId) => {
        const response = await api.post(`entries/${id}/assign_depot/`, { depot_id: depotId });
        return response.data;
    },
    markLoaded: async (id) => {
        const response = await api.post(`entries/${id}/mark_loaded/`);
        return response.data;
    }
};
