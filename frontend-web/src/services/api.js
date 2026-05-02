import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:4000/api",
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("smartGrocery.token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("smartGrocery.token");
      localStorage.removeItem("smartGrocery.user");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export function unwrap(response) {
  return response.data.data;
}

export function getErrorMessage(error) {
  return error.response?.data?.error?.message || error.message || "Something went wrong";
}
