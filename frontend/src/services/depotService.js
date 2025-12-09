import api from '../api';

export const depotService = {
    getAll: async () => {
        const response = await api.get('depots/');
        return response.data;
    }
};
