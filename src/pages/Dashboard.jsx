import { useEffect, useMemo, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Space,
  message,
  Upload,
  Popconfirm,
  Typography,
  DatePicker,
  Tooltip,
  Row,
  Col,
  Card,
  Statistic,
  Empty,
  Grid,
} from "antd";
import {
  PlusOutlined,
  DeleteOutlined,
  UploadOutlined,
  PaperClipOutlined,
  PlayCircleOutlined,
  CheckCircleOutlined,
  CheckSquareOutlined,
  DownloadOutlined,
  UserSwitchOutlined,
  ClockCircleOutlined,
  FlagOutlined,
  FireOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import { tasksApi, usersApi, filesApi } from "../lib/api";
import { useAuth } from "../lib/auth.jsx";

const { useBreakpoint } = Grid;

const STATUS_STYLES = {
  CREATED:     { bg: "#f1f5f9", color: "#475569" },
  ASSIGNED:    { bg: "#dbeafe", color: "#1d4ed8" },
  IN_PROGRESS: { bg: "#fef3c7", color: "#92400e" },
  RESOLVED:    { bg: "#fde68a", color: "#b45309" },
  DONE:        { bg: "#dcfce7", color: "#166534" },
};

const PRIORITY_COLORS = { HIGH: "red", MEDIUM: "green", LOW: "blue" };

function StatusPill({ value }) {
  const s = STATUS_STYLES[value] || STATUS_STYLES.CREATED;
  return (
    <span className="status-pill" style={{ background: s.bg, color: s.color }}>
      {value}
    </span>
  );
}

export default function Dashboard() {
  const { user, isSupervisor } = useAuth();
  const screens = useBreakpoint();
  const isMobile = !screens.md;
  const [tasks, setTasks] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [filesTask, setFilesTask] = useState(null);
  const [assignTask, setAssignTask] = useState(null);
  const [form] = Form.useForm();
  const [assignForm] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const tasksReq = tasksApi.list().catch(() => []);
      const empReq = isSupervisor
        ? usersApi.list("EMPLOYEE").catch(() => [])
        : Promise.resolve([]);
      const [t, e] = await Promise.all([tasksReq, empReq]);
      setTasks(Array.isArray(t) ? t : []);
      setEmployees(Array.isArray(e) ? e : []);
    } catch {
      message.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSupervisor]);

  const stats = useMemo(() => {
    const by = { CREATED: 0, ASSIGNED: 0, IN_PROGRESS: 0, RESOLVED: 0, DONE: 0 };
    tasks.forEach((t) => { if (t.status && by[t.status] !== undefined) by[t.status]++; });
    return by;
  }, [tasks]);

  const onCreate = async () => {
    const v = await form.validateFields();
    try {
      await tasksApi.create({
        title: v.title,
        description: v.description,
        priority: v.priority,
        dueDate: v.dueDate ? v.dueDate.format("YYYY-MM-DD") : null,
        assignedTo: v.assignedTo || null,
      });
      message.success("Task created");
      setCreateOpen(false);
      form.resetFields();
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Create failed");
    }
  };

  const transition = async (fn, id, okMsg) => {
    try {
      await fn(id);
      message.success(okMsg);
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Action failed");
    }
  };

  const onAssign = async () => {
    const v = await assignForm.validateFields();
    try {
      await tasksApi.assign(assignTask.id, v.employeeId);
      message.success("Assigned");
      setAssignTask(null);
      assignForm.resetFields();
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Assign failed");
    }
  };

  const renderActions = (row) => {
    const buttons = [];

    if (isSupervisor) {
      if (row.status === "CREATED" || row.status === "ASSIGNED") {
        buttons.push(
          <Tooltip title="Assign / reassign" key="assign">
            <Button
              size="small"
              icon={<UserSwitchOutlined />}
              onClick={() => {
                setAssignTask(row);
                assignForm.setFieldsValue({ employeeId: row.assignedTo?.id });
              }}
            />
          </Tooltip>
        );
      }
      if (row.status === "RESOLVED" && row.createdBy?.id === user?.id) {
        buttons.push(
          <Tooltip title="Confirm done" key="confirm">
            <Button
              size="small"
              type="primary"
              icon={<CheckSquareOutlined />}
              onClick={() => transition(tasksApi.confirm, row.id, "Confirmed")}
            />
          </Tooltip>
        );
      }
      if (row.createdBy?.id === user?.id && row.status !== "DONE") {
        buttons.push(
          <Popconfirm key="del" title="Delete this task?" onConfirm={() => transition((i) => tasksApi.remove(i), row.id, "Deleted")}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        );
      }
    } else {
      const mine = row.assignedTo?.id === user?.id;
      if (mine && row.status === "ASSIGNED") {
        buttons.push(
          <Tooltip title="Start work" key="start">
            <Button
              size="small"
              icon={<PlayCircleOutlined />}
              onClick={() => transition(tasksApi.start, row.id, "Started")}
            />
          </Tooltip>
        );
      }
      if (mine && row.status === "IN_PROGRESS") {
        buttons.push(
          <Tooltip title="Submit for review" key="resolve">
            <Button
              size="small"
              type="primary"
              icon={<CheckCircleOutlined />}
              onClick={() => transition(tasksApi.resolve, row.id, "Submitted for review")}
            />
          </Tooltip>
        );
      }
    }

    buttons.push(
      <Tooltip title="Files" key="files">
        <Button size="small" icon={<PaperClipOutlined />} onClick={() => setFilesTask(row)} />
      </Tooltip>
    );
    return <Space size="small">{buttons}</Space>;
  };

  const columns = [
    {
      title: "Title",
      dataIndex: "title",
      key: "title",
      render: (t, row) => (
        <div>
          <div style={{ fontWeight: 600, color: "#0f172a" }}>{t}</div>
          {row.description && (
            <div style={{ color: "#64748b", fontSize: 12, marginTop: 2, maxWidth: 320, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {row.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 140,
      render: (s) => <StatusPill value={s} />,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      width: 100,
      render: (p) => <Tag color={PRIORITY_COLORS[p] || "default"}>{p || "—"}</Tag>,
    },
    {
      title: "Assignee",
      key: "assignee",
      render: (_, r) =>
        r.assignedTo
          ? (`${r.assignedTo.firstName || ""} ${r.assignedTo.lastName || ""}`.trim() || r.assignedTo.email)
          : <Typography.Text type="secondary">Unassigned</Typography.Text>,
    },
    {
      title: "Due",
      dataIndex: "dueDate",
      key: "dueDate",
      width: 120,
      render: (d) => d ? dayjs(d).format("MMM D, YYYY") : "—",
    },
    {
      title: "Actions",
      key: "actions",
      width: 200,
      fixed: isMobile ? undefined : "right",
      render: (_, row) => renderActions(row),
    },
  ];

  const statCards = [
    { label: "Created", value: stats.CREATED, color: "#475569", icon: <ClockCircleOutlined /> },
    { label: "Assigned", value: stats.ASSIGNED, color: "#1d4ed8", icon: <FlagOutlined /> },
    { label: "In Progress", value: stats.IN_PROGRESS, color: "#92400e", icon: <FireOutlined /> },
    { label: "Resolved", value: stats.RESOLVED, color: "#b45309", icon: <CheckCircleOutlined /> },
    { label: "Done", value: stats.DONE, color: "#166534", icon: <CheckSquareOutlined /> },
  ];

  return (
    <div className="app-page">
      <div className="app-page-header">
        <div>
          <Typography.Title level={3} style={{ margin: 0 }}>Tasks</Typography.Title>
          <Typography.Text type="secondary">
            {isSupervisor ? "All tasks across your team" : "Your assigned work"}
          </Typography.Text>
        </div>
        {isSupervisor && (
          <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            New Task
          </Button>
        )}
      </div>

      <Row gutter={[12, 12]} className="app-stat-grid">
        {statCards.map((c) => (
          <Col xs={12} sm={12} md={8} lg={Math.floor(24 / statCards.length)} key={c.label}>
            <Card className="app-stat-card" bodyStyle={{ padding: 16 }}>
              <Statistic
                title={<span style={{ color: "#64748b", fontSize: 12 }}>{c.label}</span>}
                value={c.value}
                valueStyle={{ color: c.color, fontWeight: 700 }}
                prefix={<span style={{ color: c.color, marginRight: 4 }}>{c.icon}</span>}
              />
            </Card>
          </Col>
        ))}
      </Row>

      <div className="app-table-wrap">
        <Table
          rowKey="id"
          loading={loading}
          columns={columns}
          dataSource={tasks}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: <div className="app-empty">No tasks yet</div> }}
        />
      </div>

      <Modal
        title="New Task"
        open={createOpen}
        onOk={onCreate}
        onCancel={() => setCreateOpen(false)}
        okText="Create"
        destroyOnClose
      >
        <Form form={form} layout="vertical" initialValues={{ priority: "MEDIUM" }}>
          <Form.Item label="Title" name="title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item label="Priority" name="priority">
            <Select
              options={[
                { value: "LOW", label: "Low" },
                { value: "MEDIUM", label: "Medium" },
                { value: "HIGH", label: "High" },
              ]}
            />
          </Form.Item>
          <Form.Item label="Assign to" name="assignedTo">
            <Select
              allowClear
              placeholder="Optional — leave empty to assign later"
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.firstName || ""} ${e.lastName || ""}`.trim() || e.email,
              }))}
            />
          </Form.Item>
          <Form.Item label="Due date" name="dueDate">
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Assign task"
        open={!!assignTask}
        onOk={onAssign}
        onCancel={() => setAssignTask(null)}
        okText="Assign"
        destroyOnClose
      >
        <Form form={assignForm} layout="vertical">
          <Form.Item label="Employee" name="employeeId" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.firstName || ""} ${e.lastName || ""}`.trim() || e.email,
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      <FilesModal task={filesTask} onClose={() => setFilesTask(null)} />
    </div>
  );
}

function FilesModal({ task, onClose }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!task) return;
    setLoading(true);
    try {
      const f = await filesApi.listByTask(task.id);
      setFiles(Array.isArray(f) ? f : []);
    } catch {
      setFiles([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (task) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  if (!task) return null;

  const upload = async (file) => {
    try {
      await filesApi.upload(task.id, file);
      message.success("Uploaded");
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Upload failed");
    }
    return false;
  };

  const download = async (f) => {
    try {
      const blob = await filesApi.download(f.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = f.fileName || `file-${f.id}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      message.error("Download failed");
    }
  };

  const remove = async (id) => {
    try {
      await filesApi.remove(id);
      load();
    } catch {
      message.error("Delete failed");
    }
  };

  return (
    <Modal
      open={!!task}
      title={`Files — ${task.title}`}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      <Upload beforeUpload={upload} showUploadList={false}>
        <Button icon={<UploadOutlined />} type="primary" style={{ marginBottom: 12 }}>
          Upload File
        </Button>
      </Upload>
      <Table
        size="small"
        rowKey="id"
        loading={loading}
        dataSource={files}
        pagination={false}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No files yet" /> }}
        columns={[
          { title: "Name", dataIndex: "fileName", key: "fileName" },
          {
            title: "Size",
            dataIndex: "fileSize",
            key: "fileSize",
            width: 100,
            render: (s) => (s ? `${Math.round(s / 1024)} KB` : "—"),
          },
          {
            title: "",
            key: "a",
            width: 100,
            render: (_, r) => (
              <Space>
                <Button size="small" icon={<DownloadOutlined />} onClick={() => download(r)} />
                <Popconfirm title="Delete?" onConfirm={() => remove(r.id)}>
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />
    </Modal>
  );
}
