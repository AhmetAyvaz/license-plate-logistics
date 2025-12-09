import api from '../api';

export const reportService = {
    getPlateReport: async (params) => {
        const response = await api.get('reports/plate/', { params });
        return response.data;
    },
    getUserReport: async (params) => {
        const response = await api.get('reports/user/', { params });
        return response.data;
    },
    getDailyReport: async (params) => {
        const response = await api.get('reports/daily/', { params });
        return response.data;
    }
};
