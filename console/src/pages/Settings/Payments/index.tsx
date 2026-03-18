import { useState, useEffect } from "react";
import {
  Card,
  Row,
  Col,
  Table,
  Button,
  Modal,
  Form,
  Select,
  Input,
  Statistic,
  Tag,
  Space,
  Empty,
  Spin,
  message,
} from "antd";
import {
  DollarOutlined,
  CheckOutlined,
  CloseOutlined,
  ClockCircleOutlined,
  BarChartOutlined,
} from "@ant-design/icons";

interface PaymentApproval {
  request_id: string;
  query_type: string;
  provider: string;
  amount: number | null;
  user_email: string;
  risk_level: string;
  status: string;
  created_at: string;
  reason?: string;
}

interface PaymentStats {
  period_days: number;
  total_operations: number;
  approvals_requested: number;
  approvals_granted: number;
  approvals_rejected: number;
  by_risk_level: Record<string, number>;
}

export default function PaymentsPage() {
  const [approvals, setApprovals] = useState<PaymentApproval[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [queryModalVisible, setQueryModalVisible] = useState(false);
  const [approvalModalVisible, setApprovalModalVisible] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<PaymentApproval | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [form] = Form.useForm();

  // Fetch pending approvals
  const fetchApprovals = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/approvals/pending");
      const data = await res.json();
      setApprovals(data);
    } catch (error) {
      message.error("Failed to fetch approvals");
    }
    setLoading(false);
  };

  // Fetch payment statistics
  const fetchStats = async () => {
    try {
      const res = await fetch("/api/payments/stats?days=30");
      const data = await res.json();
      setStats(data);
    } catch (error) {
      message.error("Failed to fetch payment statistics");
    }
  };

  // Load data on mount
  useEffect(() => {
    fetchApprovals();
    fetchStats();
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      fetchApprovals();
      fetchStats();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Approve an operation
  const handleApprove = async (requestId: string) => {
    try {
      const res = await fetch(`/api/payments/approvals/${requestId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve",
          approver_email: "clerk@company",
        }),
      });
      if (res.ok) {
        message.success("Approval granted");
        setApprovalModalVisible(false);
        fetchApprovals();
        fetchStats();
      } else {
        message.error("Failed to approve");
      }
    } catch (error) {
      message.error("Error processing approval");
    }
  };

  // Reject an operation
  const handleReject = async (requestId: string) => {
    if (!rejectionReason.trim()) {
      message.warning("Please provide a rejection reason");
      return;
    }
    try {
      const res = await fetch(`/api/payments/approvals/${requestId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject",
          reason: rejectionReason,
          approver_email: "clerk@company",
        }),
      });
      if (res.ok) {
        message.success("Request rejected");
        setApprovalModalVisible(false);
        setRejectionReason("");
        fetchApprovals();
        fetchStats();
      } else {
        message.error("Failed to reject request");
      }
    } catch (error) {
      message.error("Error processing rejection");
    }
  };

  // Submit a payment query
  const handleQuerySubmit = async (values: any) => {
    try {
      const res = await fetch("/api/payments/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query_type: values.query_type,
          provider: values.provider || "mpesa",
          amount: values.amount ? parseFloat(values.amount) : null,
          phone_number: values.phone_number,
          start_date: values.start_date,
          end_date: values.end_date,
          description: values.description,
        }),
      });
      if (res.ok) {
        const result = await res.json();
        message.success(
          result.data.status === "executed"
            ? "Query executed successfully"
            : `Approval requested: ${result.approval_request_id}`
        );
        setQueryModalVisible(false);
        form.resetFields();
        fetchApprovals();
        fetchStats();
      } else {
        message.error("Failed to execute query");
      }
    } catch (error) {
      message.error("Error executing query");
    }
  };

  const getRiskLevelColor = (level: string) => {
    const colors: Record<string, string> = {
      low: "green",
      medium: "blue",
      high: "orange",
      critical: "red",
    };
    return colors[level] || "default";
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "processing",
      approved: "success",
      rejected: "error",
    };
    return colors[status] || "default";
  };

  const approvalsColumns = [
    {
      title: "Request ID",
      dataIndex: "request_id",
      key: "request_id",
      width: 120,
      render: (id: string) => id.slice(0, 8) + "...",
    },
    {
      title: "Operation",
      dataIndex: "query_type",
      key: "query_type",
      width: 140,
    },
    {
      title: "Provider",
      dataIndex: "provider",
      key: "provider",
      width: 100,
      render: (provider: string) => provider.toUpperCase(),
    },
    {
      title: "Amount (UGX)",
      dataIndex: "amount",
      key: "amount",
      width: 120,
      render: (amount: number | null) =>
        amount ? `${amount.toLocaleString()}` : "-",
    },
    {
      title: "Risk Level",
      dataIndex: "risk_level",
      key: "risk_level",
      width: 100,
      render: (level: string) => (
        <Tag color={getRiskLevelColor(level)}>{level.toUpperCase()}</Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>{status.toUpperCase()}</Tag>
      ),
    },
    {
      title: "Requested By",
      dataIndex: "user_email",
      key: "user_email",
      width: 150,
    },
    {
      title: "Action",
      key: "action",
      width: 180,
      render: (_: any, record: PaymentApproval) =>
        record.status === "pending" ? (
          <Space>
            <Button
              size="small"
              type="primary"
              onClick={() => {
                setSelectedApproval(record);
                setApprovalModalVisible(true);
              }}
            >
              Review
            </Button>
          </Space>
        ) : (
          <Tag color={getStatusColor(record.status)}>
            {record.status.toUpperCase()}
          </Tag>
        ),
    },
  ];

  return (
    <div style={{ padding: "24px", background: "#f5f5f5" }}>
      {/* Header */}
      <Row gutter={24} style={{ marginBottom: "24px" }}>
        <Col span={24}>
          <Card title={<h2>🌍 Payment Operations Dashboard</h2>}>
            <Space direction="vertical" style={{ width: "100%" }}>
              <p>
                Manage payment approvals and query transaction history across M-Pesa, Paystack, and MTN
                MoMo in Uganda.
              </p>
              <Button
                type="primary"
                size="large"
                onClick={() => setQueryModalVisible(true)}
              >
                <DollarOutlined /> Execute Payment Query
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>

      {/* Statistics */}
      {stats && (
        <Row gutter={24} style={{ marginBottom: "24px" }}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Total Operations"
                value={stats.total_operations}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Approvals Requested"
                value={stats.approvals_requested}
                valueStyle={{ color: "#faad14" }}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Approvals Granted"
                value={stats.approvals_granted}
                valueStyle={{ color: "#52c41a" }}
                prefix={<CheckOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Approvals Rejected"
                value={stats.approvals_rejected}
                valueStyle={{ color: "#ff4d4f" }}
                prefix={<CloseOutlined />}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* Pending Approvals Table */}
      <Card title="Pending Approvals" style={{ marginBottom: "24px" }}>
        <Spin spinning={loading}>
          {approvals.length > 0 ? (
            <Table
              dataSource={approvals}
              columns={approvalsColumns}
              rowKey="request_id"
              pagination={{ pageSize: 10 }}
              size="small"
            />
          ) : (
            <Empty description="No pending approvals" />
          )}
        </Spin>
      </Card>

      {/* Payment Query Modal */}
      <Modal
        title="Execute Payment Query"
        visible={queryModalVisible}
        onCancel={() => {
          setQueryModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleQuerySubmit}
        >
          <Form.Item
            label="Query Type"
            name="query_type"
            rules={[{ required: true, message: "Please select a query type" }]}
          >
            <Select placeholder="Select operation">
              <Select.Option value="check_status">Check Transaction Status</Select.Option>
              <Select.Option value="get_history">Get Transaction History</Select.Option>
              <Select.Option value="get_balance">Get Account Balance</Select.Option>
              <Select.Option value="list_recent">List Recent Transactions</Select.Option>
              <Select.Option value="process_refund">Process Refund (High)</Select.Option>
              <Select.Option value="reverse_transaction">Reverse Transaction (High)</Select.Option>
              <Select.Option value="initiate_disbursement">Initiate Disbursement (High)</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="Provider"
            name="provider"
            initialValue="mpesa"
          >
            <Select>
              <Select.Option value="mpesa">M-Pesa</Select.Option>
              <Select.Option value="paystack">Paystack</Select.Option>
              <Select.Option value="mtn_momo">MTN MoMo</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="Phone Number (if applicable)"
            name="phone_number"
          >
            <Input placeholder="+256..." />
          </Form.Item>

          <Form.Item
            label="Amount (UGX)"
            name="amount"
          >
            <Input type="number" placeholder="Enter amount" />
          </Form.Item>

          <Form.Item
            label="Description"
            name="description"
          >
            <Input.TextArea rows={3} placeholder="Reason for this operation" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              Submit Query
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      {/* Approval Review Modal */}
      <Modal
        title={`Review Approval - ${selectedApproval?.request_id.slice(0, 8)}`}
        visible={approvalModalVisible}
        onCancel={() => {
          setApprovalModalVisible(false);
          setRejectionReason("");
        }}
        footer={null}
        width={500}
      >
        {selectedApproval && (
          <div>
            <Card style={{ marginBottom: "16px" }}>
              <div style={{ marginBottom: "12px" }}>
                <strong>Operation:</strong> {selectedApproval.query_type}
              </div>
              <div style={{ marginBottom: "12px" }}>
                <strong>Provider:</strong> {selectedApproval.provider.toUpperCase()}
              </div>
              {selectedApproval.amount && (
                <div style={{ marginBottom: "12px" }}>
                  <strong>Amount:</strong> UGX {selectedApproval.amount.toLocaleString()}
                </div>
              )}
              <div style={{ marginBottom: "12px" }}>
                <strong>Risk Level:</strong>{" "}
                <Tag color={getRiskLevelColor(selectedApproval.risk_level)}>
                  {selectedApproval.risk_level.toUpperCase()}
                </Tag>
              </div>
              <div>
                <strong>Requested By:</strong> {selectedApproval.user_email}
              </div>
              {selectedApproval.reason && (
                <div style={{ marginTop: "12px" }}>
                  <strong>Reason:</strong> {selectedApproval.reason}
                </div>
              )}
            </Card>

            <Card title="Decision" style={{ marginBottom: "16px" }}>
              <Form layout="vertical">
                <Form.Item label="Rejection Reason (if rejecting)">
                  <Input.TextArea
                    rows={3}
                    placeholder="Enter reason (optional)"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  />
                </Form.Item>
              </Form>
            </Card>

            <Space style={{ width: "100%", justifyContent: "flex-end" }}>
              <Button onClick={() => {
                setApprovalModalVisible(false);
                setRejectionReason("");
              }}>
                Cancel
              </Button>
              <Button
                danger
                onClick={() => handleReject(selectedApproval.request_id)}
              >
                Reject
              </Button>
              <Button
                type="primary"
                onClick={() => handleApprove(selectedApproval.request_id)}
              >
                Approve
              </Button>
            </Space>
          </div>
        )}
      </Modal>
    </div>
  );
}
