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

export const fetchTasks = async (department?: string) => {
  const url = department && department !== 'Judge' ? `/tasks/?department=${department}` : '/tasks/';
  const response = await apiClient.get(url);
  return response.data;
};

export const updateTaskStatus = async (taskId: number, status: string) => {
  const response = await apiClient.patch(`/tasks/${taskId}/status`, { status });
  return response.data;
};
