import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
} from "antd";
import {
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  UploadOutlined,
  PaperClipOutlined,
} from "@ant-design/icons";
import { tasksApi, usersApi, filesApi } from "../../lib/api";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardPage,
});

const STATUS = [
  { value: "TODO", label: "To Do", color: "default" },
  { value: "IN_PROGRESS", label: "In Progress", color: "processing" },
  { value: "DONE", label: "Done", color: "success" },
];

function DashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filesModal, setFilesModal] = useState(null);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const [t, u] = await Promise.all([
        tasksApi.list().catch(() => []),
        usersApi.list().catch(() => []),
      ]);
      setTasks(Array.isArray(t) ? t : t?.content || []);
      setUsers(Array.isArray(u) ? u : u?.content || []);
    } catch (e) {
      message.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEdit = (task) => {
    setEditing(task);
    form.setFieldsValue(task);
    setModalOpen(true);
  };

  const onSubmit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) {
        await tasksApi.update(editing.id, values);
        message.success("Task updated");
      } else {
        await tasksApi.create(values);
        message.success("Task created");
      }
      setModalOpen(false);
      load();
    } catch (e) {
      message.error(e?.response?.data?.message || "Save failed");
    }
  };

  const onDelete = async (id) => {
    try {
      await tasksApi.remove(id);
      message.success("Deleted");
      load();
    } catch {
      message.error("Delete failed");
    }
  };

  const onStatus = async (id, status) => {
    try {
      await tasksApi.updateStatus(id, status);
      load();
    } catch {
      message.error("Status update failed");
    }
  };

  const columns = [
    { title: "Title", dataIndex: "title", key: "title" },
    {
      title: "Description",
      dataIndex: "description",
      key: "description",
      ellipsis: true,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 180,
      render: (s, row) => (
        <Select
          size="small"
          value={s}
          style={{ width: 150 }}
          onChange={(v) => onStatus(row.id, v)}
          options={STATUS.map((x) => ({ value: x.value, label: x.label }))}
        />
      ),
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      render: (p) => <Tag color={p === "HIGH" ? "red" : p === "LOW" ? "blue" : "green"}>{p || "—"}</Tag>,
    },
    {
      title: "Assignee",
      dataIndex: "assigneeId",
      key: "assigneeId",
      render: (id, row) =>
        users.find((u) => u.id === (id || row.assignee?.id))?.username ||
        row.assignee?.username ||
        "—",
    },
    {
      title: "Due",
      dataIndex: "dueDate",
      key: "dueDate",
      render: (d) => (d ? new Date(d).toLocaleDateString() : "—"),
    },
    {
      title: "Actions",
      key: "actions",
      width: 200,
      render: (_, row) => (
        <Space>
          <Button
            size="small"
            icon={<PaperClipOutlined />}
            onClick={() => setFilesModal(row)}
          >
            Files
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
          <Popconfirm title="Delete this task?" onConfirm={() => onDelete(row.id)}>
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <Typography.Title level={3} className="!mb-0">
          Tasks
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          New Task
        </Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={tasks}
        bordered
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title={editing ? "Edit Task" : "New Task"}
        open={modalOpen}
        onOk={onSubmit}
        onCancel={() => setModalOpen(false)}
        okText="Save"
      >
        <Form form={form} layout="vertical">
          <Form.Item label="Title" name="title" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item label="Status" name="status" initialValue="TODO">
            <Select options={STATUS.map((x) => ({ value: x.value, label: x.label }))} />
          </Form.Item>
          <Form.Item label="Priority" name="priority" initialValue="MEDIUM">
            <Select
              options={[
                { value: "LOW", label: "Low" },
                { value: "MEDIUM", label: "Medium" },
                { value: "HIGH", label: "High" },
              ]}
            />
          </Form.Item>
          <Form.Item label="Assignee" name="assigneeId">
            <Select
              allowClear
              options={users.map((u) => ({ value: u.id, label: u.username || u.email }))}
            />
          </Form.Item>
          <Form.Item label="Due Date" name="dueDate">
            <Input type="date" />
          </Form.Item>
        </Form>
      </Modal>

      <FilesModal task={filesModal} onClose={() => setFilesModal(null)} />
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
    // eslint-disable-next-line
  }, [task]);

  if (!task) return null;

  const upload = async (file) => {
    try {
      await filesApi.upload(task.id, file);
      message.success("Uploaded");
      load();
    } catch {
      message.error("Upload failed");
    }
    return false;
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
    >
      <Upload beforeUpload={upload} showUploadList={false}>
        <Button icon={<UploadOutlined />} type="primary" className="mb-3">
          Upload File
        </Button>
      </Upload>
      <Table
        size="small"
        rowKey="id"
        loading={loading}
        dataSource={files}
        pagination={false}
        columns={[
          { title: "Name", dataIndex: "name", key: "name" },
          {
            title: "Size",
            dataIndex: "size",
            key: "size",
            render: (s) => (s ? `${Math.round(s / 1024)} KB` : "—"),
          },
          {
            title: "",
            key: "a",
            width: 60,
            render: (_, r) => (
              <Popconfirm title="Delete?" onConfirm={() => remove(r.id)}>
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            ),
          },
        ]}
      />
    </Modal>
  );
}
