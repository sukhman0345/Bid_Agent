import api from './api';

const ragService = {
  retrieveContext: async (leadText, topK = 5) => {
    const response = await api.post('/rag/retrieve', {
      lead_text: leadText,
      top_k: topK,
    });
    return response.data; // { retrieved_projects: [...] }
  },

  generateCoverLetter: async (leadText, topK = 5, tone = 'professional') => {
    const response = await api.post('/rag/generate-cover-letter', {
      lead_text: leadText,
      top_k: topK,
      tone: tone,
    });
    return response.data; // { cover_letter, retrieved_projects: [...] }
  },

  getActiveAIModel: async () => {
    const response = await api.get('/rag/active-model');
    return response.data; // { provider_name, model_name }
  },
};

export default ragService;
