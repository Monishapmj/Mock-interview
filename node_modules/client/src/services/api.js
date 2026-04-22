import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:5000/api',
});

// Add Token to requests
API.interceptors.request.use((req) => {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
        const { token } = JSON.parse(userInfo);
        req.headers.Authorization = `Bearer ${token}`;
    }
    return req;
});

export const getDashboardStats = () => API.get('/analytics/dashboard');
export const startInterview = (data) => API.post('/interview/start', data);
export const uploadResume = (formData) => API.post('/resume/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getInterview = (id) => API.get(`/interview/${id}`);
export const submitAnswer = (id, answer) => API.post(`/interview/${id}/answer`, { userAnswer: answer });
export const getHistory = () => API.get('/interview/user/history');
export const deleteInterview = (id) => API.delete(`/interview/${id}`);
export const sendReportEmail = (id) => API.post(`/interview/${id}/send-report`);
export const reviewIncompleteInterview = (id) => API.post(`/interview/${id}/review`);

export default API;
