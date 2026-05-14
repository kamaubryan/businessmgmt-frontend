import axios from "axios";

// ============================================================
// Spring Boot backend base URL
// ============================================================
export const API = process.env.REACT_APP_API_URL || "http://localhost:8087/api";

const http = axios.create({ baseURL: API });

// Attach Basic auth header from localStorage to every request
http.interceptors.request.use((config) => {
  const basic = localStorage.getItem("basic");
  if (basic) config.headers.Authorization = `Basic ${basic}`;
  return config;
});

// On 401, clear creds and bounce to /login
http.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem("basic");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(err);
  }
);

// ---------- AUTH ----------
export const authApi = {
  // Email+password are sent as a one-off Basic header (we don't read localStorage here)
  login: (email, password) => {
    const basic = btoa(`${email}:${password}`);
    return axios
      .post(`${API}/auth/login`, null, {
        headers: { Authorization: `Basic ${basic}` },
      })
      .then((r) => ({ basic, ...r.data }));
  },
  me: () => http.get("/auth/me").then((r) => r.data),
};

// ---------- USERS (supervisor only) ----------
export const usersApi = {
  list: (role) =>
    http
      .get("/users", { params: role ? { role } : {} })
      .then((r) => r.data),
  get: (id) => http.get(`/users/${id}`).then((r) => r.data),
  create: (data) => http.post("/users", data).then((r) => r.data),
  remove: (id) => http.delete(`/users/${id}`).then((r) => r.data),
  counts: () => http.get("/users/count").then((r) => r.data),
};

// ---------- TASKS ----------
export const tasksApi = {
  list: () => http.get("/tasks").then((r) => r.data),
  get: (id) => http.get(`/tasks/${id}`).then((r) => r.data),
  create: (data) => http.post("/tasks", data).then((r) => r.data),
  remove: (id) => http.delete(`/tasks/${id}`).then((r) => r.data),

  // Workflow transitions (each one is role-locked on the backend)
  assign: (id, employeeId) =>
    http.put(`/tasks/${id}/assign`, null, { params: { employeeId } }).then((r) => r.data),
  start: (id) => http.put(`/tasks/${id}/start`).then((r) => r.data),
  resolve: (id) => http.put(`/tasks/${id}/resolve`).then((r) => r.data),
  confirm: (id) => http.put(`/tasks/${id}/confirm`).then((r) => r.data),

  history: (id) => http.get(`/tasks/${id}/history`).then((r) => r.data),
};

// ---------- TASK FILES ----------
export const filesApi = {
  listByTask: (taskId) =>
    http.get(`/tasks/${taskId}/files`).then((r) => r.data),
  upload: (taskId, file) => {
    const fd = new FormData();
    fd.append("file", file);
    return http
      .post(`/tasks/${taskId}/files`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  // Returns a blob; component is expected to trigger a download
  download: (fileId) =>
    http
      .get(`/files/${fileId}/download`, { responseType: "blob" })
      .then((r) => r.data),
  remove: (fileId) => http.delete(`/files/${fileId}`).then((r) => r.data),
};

// ---------- NOTIFICATIONS ----------
export const notificationsApi = {
  list: () => http.get("/notifications").then((r) => r.data),
  unreadCount: () =>
    http.get("/notifications/unread-count").then((r) => r.data),
  markRead: (id) => http.put(`/notifications/${id}/read`).then((r) => r.data),
};

// ---------- Local credential store ----------
export const credStore = {
  get: () => localStorage.getItem("basic"),
  set: (basic) => localStorage.setItem("basic", basic),
  clear: () => {
    localStorage.removeItem("basic");
    localStorage.removeItem("user");
  },
};

export const userStore = {
  get: () => {
    const v = localStorage.getItem("user");
    return v ? JSON.parse(v) : null;
  },
  set: (u) => localStorage.setItem("user", JSON.stringify(u)),
};

export default http;
