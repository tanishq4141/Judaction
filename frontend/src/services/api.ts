import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const uploadJudgment = async (
  file: File, 
  caseNumber: string, 
  caseTitle: string, 
  court: string, 
  bench: string
) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('case_number', caseNumber);
  formData.append('case_title', caseTitle);
  formData.append('court', court);
  formData.append('bench', bench);
  
  const response = await apiClient.post('/judgments/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const fetchJudgments = async () => {
  const response = await apiClient.get('/judgments/');
  return response.data;
}

export const fetchTasks = async (department?: string, role?: string) => {
  const params = new URLSearchParams();
  if (department && department !== 'Judge') params.append('department', department);
  if (role) params.append('role', role);
  
  const response = await apiClient.get(`/tasks/?${params.toString()}`);
  return response.data;
};

export const updateTaskStatus = async (taskId: number, status: string) => {
  const response = await apiClient.patch(`/tasks/${taskId}/status`, { status });
  return response.data;
};

export const publishDrafts = async (caseId: string) => {
  const response = await apiClient.post(`/tasks/publish/${caseId}`);
  return response.data;
};

export const editTask = async (taskId: number, data: any) => {
  const response = await apiClient.put(`/tasks/${taskId}`, data);
  return response.data;
};

export const deleteTask = async (taskId: number) => {
  const response = await apiClient.delete(`/tasks/${taskId}`);
  return response.data;
};

export const createTask = async (judgmentId: number, caseId: string, data: any) => {
  const response = await apiClient.post(`/tasks/?judgment_id=${judgmentId}&case_id=${caseId}`, data);
  return response.data;
};
