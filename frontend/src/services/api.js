import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api",
  timeout: 15000,
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const msg =
      err.response?.data?.error ||
      err.response?.data?.message ||
      err.message ||
      "Unknown error";
    return Promise.reject(new Error(msg));
  }
);

export const validateConfig = () => api.get("/config/validate");
export const getProjects = () => api.get("/jira/projects");
export const searchIssues = (project, query) =>
  api.get("/jira/issues", { params: { project, query } });
export const getIssueTypes = (projectKey) =>
  api.get(`/jira/issuetypes/${projectKey}`);
export const createTest = (payload) => api.post("/xray/tests", payload);
export const getXrayTests = (project, limit = 20) =>
  api.get("/xray/tests", { params: { project, limit } });
export const getXrayTestDetail = (testKey) =>
  api.get(`/xray/tests/${encodeURIComponent(testKey)}`);
export const linkTest = (testKey, issueKey) =>
  api.post("/xray/link", { testKey, issueKey });

export default api;
