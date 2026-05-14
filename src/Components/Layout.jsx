import { useEffect, useState } from "react";
import {
  Menu,
  Button,
  Avatar,
  Dropdown,
  Badge,
  Drawer,
  Grid,
  Typography,
} from "antd";
import {
  CheckSquareOutlined,
  TeamOutlined,
  LogoutOutlined,
  UserOutlined,
  BellOutlined,
  MenuOutlined,
} from "@ant-design/icons";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { notificationsApi } from "../lib/api";

const { useBreakpoint } = Grid;

export default function Layout() {
  const { user, logout, isSupervisor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const [unread, setUnread] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const tick = () => {
      notificationsApi
        .unreadCount()
        .then((r) => {
          if (!cancelled) setUnread(r?.count || 0);
        })
        .catch(() => {});
    };
    tick();
    const id = setInterval(tick, 15000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [location.pathname]);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const navItems = [
    {
      key: "/dashboard",
      icon: <CheckSquareOutlined />,
      label: <Link to="/dashboard">Tasks</Link>,
    },
    ...(isSupervisor
      ? [
          {
            key: "/users",
            icon: <TeamOutlined />,
            label: <Link to="/users">Users</Link>,
          },
        ]
      : []),
    {
      key: "/notifications",
      icon: (
        <Badge count={unread} size="small" offset={[0, -2]}>
          <BellOutlined />
        </Badge>
      ),
      label: <Link to="/notifications">Notifications</Link>,
    },
  ];

  const userMenu = {
    items: [
      {
        key: "logout",
        icon: <LogoutOutlined />,
        label: "Logout",
        onClick: () => {
          logout();
          navigate("/login");
        },
      },
    ],
  };

  const userLabel = user
    ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email
    : "Account";

  return (
    <div className="app-min-h-screen">
      <header className="app-header">
        <div className="app-brand">
          {isMobile && (
            <Button
              type="text"
              icon={<MenuOutlined />}
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            />
          )}
          <div className="app-logo-dot" style={{ width: 32, height: 32, borderRadius: 8 }} />
          <span style={{ fontSize: 16 }}>Task Manager</span>
        </div>

        {!isMobile && (
          <Menu
            mode="horizontal"
            selectedKeys={[location.pathname]}
            items={navItems}
            style={{
              flex: 1,
              justifyContent: "center",
              borderBottom: "none",
              background: "transparent",
              minWidth: 0,
            }}
          />
        )}

        <Dropdown menu={userMenu} placement="bottomRight">
          <Button type="text" style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px" }}>
            <Avatar size="small" icon={<UserOutlined />} style={{ background: "#16a34a" }} />
            {!isMobile && <span style={{ maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis" }}>{userLabel}</span>}
          </Button>
        </Dropdown>
      </header>

      <Drawer
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="app-logo-dot" style={{ width: 28, height: 28, borderRadius: 8 }} />
            <span>Task Manager</span>
          </div>
        }
        placement="left"
        onClose={() => setDrawerOpen(false)}
        open={drawerOpen}
        width={260}
        bodyStyle={{ padding: 0 }}
      >
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={navItems}
          style={{ borderInlineEnd: "none" }}
        />
        <div style={{ padding: "12px 16px", borderTop: "1px solid #f1f5f9" }}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Signed in as
          </Typography.Text>
          <div style={{ fontWeight: 500 }}>{userLabel}</div>
        </div>
      </Drawer>

      <main className="app-content">
        <Outlet />
      </main>
    </div>
  );
}
