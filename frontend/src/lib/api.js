import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const fetchHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export const fetchPersonnel = async () => {
  const response = await api.get('/personnel');
  return response.data;
};

export const fetchPersonnelRisk = async (personnelId) => {
  const response = await api.get(`/personnel/${personnelId}/risk`);
  return response.data;
};

export const fetchCommandReadiness = async () => {
  const response = await api.get('/command/readiness');
  return response.data;
};

export const fetchMissions = async () => {
  const response = await api.get('/command/missions');
  return response.data;
};

export const fetchMission = async (missionId) => {
  const response = await api.get(`/command/missions/${missionId}`);
  return response.data;
};

export const createMission = async (missionData) => {
  const response = await api.post('/command/missions', missionData);
  return response.data;
};

export const runAIMatch = async (missionId) => {
  const response = await api.post('/command/match', { mission_id: missionId });
  return response.data;
};

export const runSimulation = async (simulationData) => {
  const response = await api.post('/command/simulate', simulationData);
  return response.data;
};

export const approveMission = async (missionId) => {
  const response = await api.post('/command/approve', { mission_id: missionId });
  return response.data;
};

export const rejectMission = async (missionId) => {
  const response = await api.post('/command/reject', { mission_id: missionId });
  return response.data;
};

export const fetchAuditLogs = async () => {
  const response = await api.get('/security/audit');
  return response.data;
};

export default api;
