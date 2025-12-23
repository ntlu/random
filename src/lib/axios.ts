import axios from 'axios';

const backend = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://gmo021.cansportsvg.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor
backend.interceptors.request.use(
  (config) => {
    // You can add auth tokens here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor
backend.interceptors.response.use(
  (response) => response.data,
  (error) => {
    return Promise.reject(error);
  }
);

export default backend;
