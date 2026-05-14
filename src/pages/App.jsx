import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ConfigProvider } from "antd";
import { AuthProvider } from "../lib/auth.jsx";
import ProtectedRoute from "../Components/ProtectedRoute.jsx";
import Layout from "../Components/Layout.jsx";
import Login from "./Login.jsx";
import Dashboard from "./Dashboard.jsx";
import Users from "./Users.jsx";
import Notifications from "./Notifications.jsx";

const antdTheme = {
  token: {
    colorPrimary: "#16a34a",
    colorInfo: "#16a34a",
    colorBgBase: "#ffffff",
    colorTextBase: "#0f172a",
    borderRadius: 8,
  },
};

export default function App() {
  return (
    <ConfigProvider theme={antdTheme}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/users" element={<Users />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ConfigProvider>
  );
}
