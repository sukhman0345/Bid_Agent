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
};

export default promptService;
