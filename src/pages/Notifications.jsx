import { useEffect, useState } from "react";
import { List, Tag, Typography, Button, message, Empty, Card, Avatar } from "antd";
import { BellOutlined, CheckOutlined } from "@ant-design/icons";
import { notificationsApi } from "../lib/api";

function timeAgo(date) {
  if (!date) return "";
  const d = new Date(date);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
}

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const n = await notificationsApi.list();
      setItems(Array.isArray(n) ? n : []);
    } catch {
      message.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    try {
      await notificationsApi.markRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch {
      message.error("Failed to mark read");
    }
  };

  const markAllRead = async () => {
    const unread = items.filter((n) => !n.read);
    await Promise.all(unread.map((n) => notificationsApi.markRead(n.id).catch(() => {})));
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <div className="app-page" style={{ maxWidth: 760 }}>
      <div className="app-page-header">
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>
            <BellOutlined style={{ marginRight: 8 }} />
            Notifications
          </Typography.Title>
          <Typography.Text type="secondary">
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </Typography.Text>
        </div>
        {unreadCount > 0 && (
          <Button onClick={markAllRead} icon={<CheckOutlined />}>Mark all read</Button>
        )}
      </div>

      <Card className="app-stat-card" bodyStyle={{ padding: 0 }}>
        {!loading && items.length === 0 ? (
          <Empty description="No notifications yet" style={{ padding: 48 }} />
        ) : (
          <List
            loading={loading}
            dataSource={items}
            renderItem={(n) => (
              <List.Item
                style={{
                  padding: "16px 20px",
                  background: n.read ? "transparent" : "#f0fdf4",
                  transition: "background 0.2s",
                }}
                actions={
                  !n.read
                    ? [
                        <Button key="r" size="small" type="link" onClick={() => markRead(n.id)}>
                          Mark read
                        </Button>,
                      ]
                    : []
                }
              >
                <List.Item.Meta
                  avatar={
                    <Avatar
                      icon={<BellOutlined />}
                      style={{
                        background: n.read ? "#e2e8f0" : "#16a34a",
                        color: n.read ? "#64748b" : "#fff",
                      }}
                    />
                  }
                  title={
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      {!n.read && <Tag color="green" style={{ margin: 0 }}>NEW</Tag>}
                      <span style={{ fontWeight: n.read ? 400 : 600 }}>{n.message}</span>
                    </div>
                  }
                  description={
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      {timeAgo(n.createdAt)}
                      {n.taskId ? ` · task #${n.taskId}` : ""}
                    </span>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </div>
  );
}
