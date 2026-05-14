import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Table, Tag, Typography, message, Popconfirm, Button, Space } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { usersApi } from "../../lib/api";

export const Route = createFileRoute("/_authenticated/users")({
  component: UsersPage,
});

function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const u = await usersApi.list();
      setUsers(Array.isArray(u) ? u : u?.content || []);
    } catch {
      message.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id) => {
    try {
      await usersApi.remove(id);
      message.success("Deleted");
      load();
    } catch {
      message.error("Delete failed");
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <Typography.Title level={3}>Users</Typography.Title>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={users}
        bordered
        columns={[
          { title: "Username", dataIndex: "username", key: "username" },
          { title: "Email", dataIndex: "email", key: "email" },
          {
            title: "Role",
            dataIndex: "role",
            key: "role",
            render: (r) => (
              <Tag color={r === "ADMIN" ? "red" : r === "MANAGER" ? "blue" : "green"}>
                {r || "USER"}
              </Tag>
            ),
          },
          {
            title: "Created",
            dataIndex: "createdAt",
            key: "createdAt",
            render: (d) => (d ? new Date(d).toLocaleDateString() : "—"),
          },
          {
            title: "Actions",
            key: "actions",
            width: 100,
            render: (_, row) => (
              <Space>
                <Popconfirm title="Delete user?" onConfirm={() => remove(row.id)}>
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
}
