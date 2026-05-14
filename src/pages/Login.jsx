import { Form, Input, Button, message, Typography, Row, Col, Grid } from "antd";
import {
  CheckSquareOutlined,
  TeamOutlined,
  BellOutlined,
  PaperClipOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";

const { useBreakpoint } = Grid;

export default function Login() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const screens = useBreakpoint();

  const onFinish = async (values) => {
    try {
      await login(values);
      message.success("Welcome back");
      navigate("/dashboard");
    } catch (e) {
      message.error(e?.response?.data?.message || "Invalid email or password");
    }
  };

  const features = [
    { icon: <CheckSquareOutlined />, label: "Assign and track tasks across your team" },
    { icon: <TeamOutlined />, label: "Role-based access for supervisors and employees" },
    { icon: <PaperClipOutlined />, label: "Attach supporting documents to any task" },
    { icon: <BellOutlined />, label: "Stay updated with in-app notifications" },
  ];

  return (
    <div className="app-login-bg">
      <div className="app-login-card">
        <Row>
          {screens.md && (
            <Col xs={0} md={11} lg={10}>
              <div className="app-login-brand">
                <div className="app-logo-dot" style={{ background: "rgba(255,255,255,0.2)" }} />
                <Typography.Title level={2} style={{ color: "#fff", marginTop: 24, marginBottom: 12 }}>
                  BusinessSystem
                </Typography.Title>
                <Typography.Paragraph style={{ color: "rgba(255,255,255,0.85)", fontSize: 15 }}>
                  Coordinated task management for supervisors and their teams.
                </Typography.Paragraph>
                <ul style={{ listStyle: "none", padding: 0, marginTop: 28, display: "grid", gap: 14 }}>
                  {features.map((f, i) => (
                    <li key={i} style={{ display: "flex", alignItems: "center", gap: 12, color: "rgba(255,255,255,0.92)" }}>
                      <span style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: "rgba(255,255,255,0.15)",
                        display: "inline-flex", alignItems: "center", justifyContent: "center",
                      }}>{f.icon}</span>
                      <span>{f.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Col>
          )}

          <Col xs={24} md={13} lg={14}>
            <div className="app-login-form">
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
                <div className="app-logo-dot" />
                <div>
                  <Typography.Title level={3} style={{ margin: 0 }}>Sign in</Typography.Title>
                  <Typography.Text type="secondary">Welcome back to Task Manager</Typography.Text>
                </div>
              </div>

              <Form layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
                <Form.Item
                  label="Email"
                  name="email"
                  rules={[
                    { required: true, message: "Email required" },
                    { type: "email", message: "Enter a valid email" },
                  ]}
                >
                  <Input placeholder="you@example.com" autoComplete="username" />
                </Form.Item>
                <Form.Item
                  label="Password"
                  name="password"
                  rules={[{ required: true, message: "Password required" }]}
                >
                  <Input.Password placeholder="••••••••" autoComplete="current-password" />
                </Form.Item>
                <Button type="primary" htmlType="submit" block loading={loading} style={{ height: 44 }}>
                  Sign in
                </Button>
              </Form>

              <div style={{ marginTop: 20, fontSize: 12, color: "#64748b", textAlign: "center" }}>
                Need an account? Ask your supervisor to create one.
              </div>
            </div>
          </Col>
        </Row>
      </div>
    </div>
  );
}
