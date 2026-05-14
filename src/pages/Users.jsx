import { useEffect, useMemo, useState } from "react";
import {
  Table,
  Tag,
  Typography,
  message,
  Popconfirm,
  Button,
  Space,
  Modal,
  Form,
  Input,
  Select,
  Row,
  Col,
  Card,
  Statistic,
  Empty,
} from "antd";
import {
  DeleteOutlined,
  UserAddOutlined,
  TeamOutlined,
  CrownOutlined,
} from "@ant-design/icons";
import { usersApi } from "../lib/api";
import { useAuth } from "../lib/auth.jsx";
import { Navigate } from "react-router-dom";

export default function Users() {
  const { isSupervisor } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const u = await usersApi.list();
      setUsers(Array.isArray(u) ? u : []);
    } catch {
      message.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSupervisor) load();
  }, [isSupervisor]);

  const counts = useMemo(() => {
    const c = { EMPLOYEE: 0, SUPERVISOR: 0 };
    users.forEach((u) => { if (c[u.role] !== undefined) c[u.role]++; });
    return c;
  }, [users]);

  if (!isSupervisor) return <Navigate to="/dashboard" replace />;

  const onCreate = async () => {
    const v = await form.validateFields();
    try {
      await usersApi.create(v);
      message.success("User created");
      setCreateOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Create failed");
    }
  };

  const onRemove = async (id) => {
    try {
      await usersApi.remove(id);
      message.success("Deleted");
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Delete failed");
    }
  };

  return (
    <div className="app-page">
      <div className="app-page-header">
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>Users</Typography.Title>
          <Typography.Text type="secondary">Manage supervisors and employees</Typography.Text>
        </div>
        <Button type="primary" size="large" icon={<UserAddOutlined />} onClick={() => setCreateOpen(true)}>
          Add User
        </Button>
      </div>

      <Row gutter={[12, 12]} className="app-stat-grid">
        <Col xs={12} md={8}>
          <Card className="app-stat-card" bodyStyle={{ padding: 16 }}>
            <Statistic
              title={<span style={{ color: "#64748b", fontSize: 12 }}>Employees</span>}
              value={counts.EMPLOYEE}
              valueStyle={{ color: "#166534", fontWeight: 700 }}
              prefix={<TeamOutlined style={{ color: "#166534", marginRight: 4 }} />}
            />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card className="app-stat-card" bodyStyle={{ padding: 16 }}>
            <Statistic
              title={<span style={{ color: "#64748b", fontSize: 12 }}>Supervisors</span>}
              value={counts.SUPERVISOR}
              valueStyle={{ color: "#b91c1c", fontWeight: 700 }}
              prefix={<CrownOutlined style={{ color: "#b91c1c", marginRight: 4 }} />}
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card className="app-stat-card" bodyStyle={{ padding: 16 }}>
            <Statistic
              title={<span style={{ color: "#64748b", fontSize: 12 }}>Total</span>}
              value={users.length}
              valueStyle={{ color: "#0f172a", fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>

      <div className="app-table-wrap">
        <Table
          rowKey="id"
          loading={loading}
          dataSource={users}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: <Empty description="No users yet" /> }}
          columns={[
            {
              title: "Name",
              key: "name",
              render: (_, r) => (
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {`${r.firstName || ""} ${r.lastName || ""}`.trim() || "—"}
                  </div>
                  <div style={{ color: "#64748b", fontSize: 12 }}>{r.email}</div>
                </div>
              ),
            },
            {
              title: "Role",
              dataIndex: "role",
              key: "role",
              width: 140,
              render: (r) => (
                <Tag color={r === "SUPERVISOR" ? "red" : "green"}>{r}</Tag>
              ),
            },
            {
              title: "Created",
              dataIndex: "createdAt",
              key: "createdAt",
              width: 140,
              render: (d) => (d ? new Date(d).toLocaleDateString() : "—"),
            },
            {
              title: "Actions",
              key: "actions",
              width: 100,
              render: (_, row) => (
                <Space>
                  <Popconfirm title="Delete user?" onConfirm={() => onRemove(row.id)}>
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </div>

      <Modal
        title="Add User"
        open={createOpen}
        onOk={onCreate}
        onCancel={() => setCreateOpen(false)}
        okText="Create"
        destroyOnClose
      >
        <Form form={form} layout="vertical" initialValues={{ role: "EMPLOYEE" }}>
          <Row gutter={12}>
            <Col xs={24} sm={12}>
              <Form.Item label="First name" name="firstName" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12}>
              <Form.Item label="Last name" name="lastName" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: "Required" },
              { type: "email", message: "Invalid email" },
            ]}
          >
            <Input />
          </Form.Item>
          <Form.Item label="Password" name="password" rules={[{ required: true, min: 6 }]}>
            <Input.Password />
          </Form.Item>
          <Form.Item label="Role" name="role">
            <Select
              options={[
                { value: "EMPLOYEE", label: "Employee" },
                { value: "SUPERVISOR", label: "Supervisor" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
