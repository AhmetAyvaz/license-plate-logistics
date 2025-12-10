import api from '../api';

export const roleService = {
    getAll: async () => {
        const response = await api.get('roles/');
        return response.data;
    },

    getById: async (id) => {
        const response = await api.get(`roles/${id}/`);
        return response.data;
    },

    create: async (roleData) => {
        const response = await api.post('roles/', roleData);
        return response.data;
    },

    update: async (id, roleData) => {
        const response = await api.patch(`roles/${id}/`, roleData);
        return response.data;
    },

    delete: async (id) => {
        await api.delete(`roles/${id}/`);
    }
};
