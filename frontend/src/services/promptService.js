import api from './api';

const promptService = {
  getPrompts: async () => {
    const response = await api.get('/settings/prompts');
    return response.data; // List[PromptTemplateResponse]
  },

  updatePrompts: async (payload) => {
    // payload should be an array of PromptTemplateBulkUpdate
    const response = await api.put('/settings/prompts', payload);
    return response.data; // List[PromptTemplateResponse]
  },

  getAISettings: async () => {
    const response = await api.get('/settings/ai');
    return response.data; // AISettingsResponse
  },

  updateAISettings: async (payload) => {
    // payload should be UpdateAISettingsRequest
    const response = await api.put('/settings/ai', payload);
    return response.data; // AISettingsResponse
  },

  getSupportedProviders: async () => {
    const response = await api.get('/settings/ai/providers');
    return response.data; // SupportedProvidersResponse
  },

  getSupportedModels: async () => {
    const response = await api.get('/settings/ai/models');
    return response.data; // SupportedModelsResponse
  },

  getAIProviderConfigs: async () => {
    const response = await api.get('/settings/ai-providers');
    return response.data;
  },

  createAIProviderConfig: async (payload) => {
    const response = await api.post('/settings/ai-providers', payload);
    return response.data;
  },

  updateAIProviderConfig: async (id, payload) => {
    const response = await api.put(`/settings/ai-providers/${id}`, payload);
    return response.data;
  },

  deleteAIProviderConfig: async (id) => {
    const response = await api.delete(`/settings/ai-providers/${id}`);
    return response.data;
  },

  activateAIProviderConfig: async (id) => {
    const response = await api.patch(`/settings/ai-providers/${id}/activate`);
    return response.data;
  },
};

export default promptService;
