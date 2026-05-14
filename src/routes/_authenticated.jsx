import { createFileRoute, Outlet, Navigate, Link, useNavigate } from "@tanstack/react-router";
import { Layout, Menu, Button, Avatar, Dropdown } from "antd";
import {
  CheckSquareOutlined,
  TeamOutlined,
  LogoutOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAuth } from "../lib/auth.jsx";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

function AuthLayout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) return <Navigate to="/login" />;

  return (
    <Layout className="min-h-screen">
      <Layout.Header
        style={{ background: "#fff", borderBottom: "1px solid #dcfce7" }}
        className="flex items-center justify-between px-6"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-green-600" />
          <span className="text-lg font-semibold text-slate-800">
            Task Manager
          </span>
        </div>
        <Menu
          mode="horizontal"
          className="flex-1 justify-center border-0"
          selectable={false}
          items={[
            {
              key: "tasks",
              icon: <CheckSquareOutlined />,
              label: <Link to="/dashboard">Tasks</Link>,
            },
            {
              key: "users",
              icon: <TeamOutlined />,
              label: <Link to="/users">Users</Link>,
            },
          ]}
        />
        <Dropdown
          menu={{
            items: [
              {
                key: "logout",
                icon: <LogoutOutlined />,
                label: "Logout",
                onClick: () => {
                  logout();
                  navigate({ to: "/login" });
                },
              },
            ],
          }}
        >
          <Button type="text" className="flex items-center gap-2">
            <Avatar size="small" icon={<UserOutlined />} className="bg-green-600" />
            <span>{user?.username || user?.email || "Account"}</span>
          </Button>
        </Dropdown>
      </Layout.Header>
      <Layout.Content className="bg-white p-6">
        <Outlet />
      </Layout.Content>
    </Layout>
  );
}
