import axios from 'axios';

const defaultBaseURL = import.meta.env.DEV ? 'http://localhost:4000/api/v1' : '/api/v1';
const baseURL = (import.meta.env.VITE_API_BASE_URL || defaultBaseURL).replace(/\/$/, '');

export const api = axios.create({
  baseURL,
  timeout: 15000,
});

export async function getPublicResource(path, { signal, params } = {}) {
  const response = await api.get(path, { signal, params });
  const envelope = response.data;
  if (!envelope?.success) {
    throw new Error(envelope?.message || 'The server could not return this content.');
  }
  return envelope.data;
}

export function getApiErrorMessage(error) {
  return error.response?.data?.message || error.message || 'Unable to connect to the website service.';
}
