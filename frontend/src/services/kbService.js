import api from './api';

const kbService = {
  uploadCSV: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await api.post('/kb/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data; // { message, batch_id, total_records }
  },

  getBatches: async () => {
    const response = await api.get('/kb/batches');
    return response.data; // List of BatchResponse
  },

  toggleBatch: async (id) => {
    const response = await api.patch(`/kb/batches/${id}/toggle`);
    return response.data; // BatchResponse
  },

  deleteBatch: async (id) => {
    const response = await api.delete(`/kb/batches/${id}`);
    return response.data;
  },
};

export default kbService;
