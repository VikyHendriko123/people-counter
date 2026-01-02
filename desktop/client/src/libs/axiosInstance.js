import axios from 'axios';

const backendUrl = import.meta.env.VITE_SERVER_BACKEND_URL

const axiosInstance = axios.create({
    baseURL: backendUrl,
    withCredentials: true, 
})

axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                await axios.post(`${backendUrl}/api/auth/refresh-token`, {}, { withCredentials: true });
                return axiosInstance(originalRequest);
            } catch (err) {
                console.error("Refresh token failed. Please login again.");
                return Promise.reject(err);
            }
        }

        return Promise.reject(error);
    }
)

export default axiosInstance;
