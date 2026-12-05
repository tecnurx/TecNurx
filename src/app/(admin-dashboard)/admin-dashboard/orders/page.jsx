"use client";
import TecNurxLoader from "@/components/TecNurxLoader";

import React, { useState, useEffect, useMemo } from "react";
import {
  Banknote,
  CheckCircle2,
  Users,
  Wrench,
  AlertCircle,
  Eye,
} from "lucide-react";
import Link from "next/link";
import "./adorder.css";
import { adminService } from "../../../../../services/admin/admin";
import AdminTable from "@/components/AdminTable";

const AdminOrders = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [repairs, setRepairs] = useState([]);
  const [repairStats, setRepairStats] = useState({});
  const [opsFilter, setOpsFilter] = useState("all"); // "all" | "unassigned" | "awaiting_customer_approval" | "overdue"
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  useEffect(() => {
    const fetchRepairs = async () => {
      try {
        setLoading(true);
        setError(null);
        const [repairsRes, statsRes] = await Promise.allSettled([
          adminService.getAllRepairs(),
          adminService.getRepairStats(),
        ]);

        const res = repairsRes.status === "fulfilled" ? repairsRes.value : null;
        if (!res) throw repairsRes.reason;

        const baseStats = res.stats || res.data?.stats || {};
        const engStats =
          statsRes.status === "fulfilled"
            ? statsRes.value?.data || statsRes.value?.stats || statsRes.value || {}
            : {};
        setRepairStats({ ...baseStats, ...engStats });

        const data = res.data?.repairs || res.repairs || [];
        const sortedData = [...data].sort(
          (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
        setRepairs(sortedData);
      } catch (err) {
        console.error("Failed to load repairs:", err);
        setError(err.message || "Failed to load orders. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchRepairs();
  }, []);

  const isOrderOverdue = (r) => {
    if (r?.isOverdue) return true;
    const status = (r?.status || "").toLowerCase();
    if (["completed", "delivered", "cancelled"].includes(status)) return false;
    const dueRaw = r?.slaDueAt || r?.dueAt || r?.estimatedCompletionTime;
    if (!dueRaw) return false;
    const dueTime = new Date(dueRaw).getTime();
    return !isNaN(dueTime) && dueTime < Date.now();
  };

  const opsCounts = useMemo(() => {
    const unassigned = repairs.filter((r) => !r.engineer).length;
    const awaitingApproval = repairs.filter(
      (r) => (r.status || "").toLowerCase() === "awaiting_customer_approval"
    ).length;
    const overdue = repairs.filter((r) => isOrderOverdue(r)).length;
    return { unassigned, awaitingApproval, overdue };
  }, [repairs]);

  const filteredRepairs = useMemo(() => {
    return repairs.filter((r) => {
      if (opsFilter === "unassigned" && r.engineer) return false;
      if (
        opsFilter === "awaiting_customer_approval" &&
        (r.status || "").toLowerCase() !== "awaiting_customer_approval"
      ) {
        return false;
      }
      if (opsFilter === "overdue" && !isOrderOverdue(r)) return false;

      if (dateFrom) {
        const fromTime = new Date(`${dateFrom}T00:00:00`).getTime();
        const createdTime = new Date(r.createdAt || 0).getTime();
        if (!isNaN(fromTime) && createdTime < fromTime) return false;
      }
      if (dateTo) {
        const toTime = new Date(`${dateTo}T23:59:59`).getTime();
        const createdTime = new Date(r.createdAt || 0).getTime();
        if (!isNaN(toTime) && createdTime > toTime) return false;
      }
      return true;
    });
  }, [repairs, opsFilter, dateFrom, dateTo]);

  const computedRevenue = useMemo(() => {
    return repairs.reduce((sum, r) => {
      const paid =
        Number(r.amountPaid) > 0
          ? Number(r.amountPaid)
          : r.bookingCharge?.status === "completed"
          ? Number(r.bookingCharge?.total || 0)
          : 0;
      return sum + paid;
    }, 0);
  }, [repairs]);

  const totalRevenue =
    Number(repairStats?.totalRevenue) > 0
      ? Number(repairStats.totalRevenue)
      : computedRevenue;
  const stats = [
    {
      id: 1,
      title: "Total Revenue",
      value: `₦${totalRevenue.toLocaleString()}`,
      icon: <Banknote size={24} />,
    },
    {
      id: 2,
      title: "Completed Repairs",
      value:
        repairStats?.completedRepairs ??
        repairs.filter((r) => ["completed", "delivered"].includes((r.status || "").toLowerCase())).length,
      icon: <CheckCircle2 size={24} />,
    },
    {
      id: 3,
      title: "Total Customers",
      value: repairStats?.totalCustomers ?? "0",
      icon: <Users size={24} />,
    },
    {
      id: 4,
      title: "Pending Repairs",
      value:
        repairStats?.pendingRepairs ??
        repairs.filter(
          (r) => !["completed", "delivered", "cancelled", "abandoned"].includes((r.status || "").toLowerCase())
        ).length,
      icon: <Wrench size={24} />,
    },
  ];

  const columns = [
    {
      header: "Date",
      accessor: "createdAt",
      sortable: true,
      render: (r) => (
        <span style={{ color: "#64748b", fontSize: "13px" }}>
          {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      header: "Booking Reference",
      accessor: (r) => r.bookingReference || r.reference || r._id || "",
      sortable: true,
      render: (r) => (
        <span style={{ fontWeight: "700", color: "#0f172a" }}>
          {r.bookingReference || r.reference || (r._id ? `#${r._id.slice(-8)}` : "N/A")}
        </span>
      ),
    },
    {
      header: "Customer",
      accessor: "user.fname",
      sortable: true,
      render: (r) => {
        const user = r.user || r.customer || {};
        const name = `${user.fname || ""} ${user.lname || ""}`.trim() || user.name || "Customer";
        return (
          <div>
            <div style={{ fontWeight: "600", color: "#1e293b" }}>{name}</div>
            {user.email && <div style={{ fontSize: "12px", color: "#64748b" }}>{user.email}</div>}
          </div>
        );
      },
    },
    {
      header: "Device",
      accessor: "device.brand",
      sortable: true,
      render: (r) => (
        <span style={{ fontWeight: "500", color: "#334155" }}>
          {r.device?.brand ? r.device.brand.toUpperCase() : ""}{" "}
          {r.device?.model || "Device Details N/A"}
        </span>
      ),
    },
    {
      header: "Issue",
      accessor: "issueCategory",
      render: (r) => (
        <span style={{ textTransform: "capitalize" }}>
          {r.issueCategory ? r.issueCategory.replace(/_/g, " ") : "General Repair"}
        </span>
      ),
    },
    {
      header: "Engineer",
      accessor: "engineer.fname",
      render: (r) => {
        const eng = r.engineer;
        if (!eng) return <span style={{ color: "#94a3b8" }}>Unassigned</span>;
        const name = eng.name || `${eng.fname || ""} ${eng.lname || ""}`.trim();
        return <span style={{ fontWeight: "500", color: "#0f172a" }}>{name || "Assigned"}</span>;
      },
    },
    {
      header: "Repair Status",
      accessor: "status",
      sortable: true,
      render: (r) => (
        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <span className={`status-${r.status || "pending"}`} style={{ textTransform: "capitalize" }}>
            {r.status ? r.status.replace(/_/g, " ") : "Pending"}
          </span>
          {isOrderOverdue(r) && (
            <span
              style={{
                background: "#fee2e2",
                color: "#b91c1c",
                fontSize: "11px",
                fontWeight: 700,
                padding: "2px 7px",
                borderRadius: "9999px",
              }}
            >
              Overdue
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Booking",
      accessor: "bookingCharge.total",
      sortable: true,
      render: (r) => {
        const charge = r.bookingCharge || {};
        const amount = Number(charge.total || 0);
        const rawStatus = charge.status || "pending";
        const statusLabel = rawStatus.replace(/_/g, " ");
        const isDone = rawStatus === "completed" || rawStatus === "paid";
        const isNotReq = rawStatus === "not_required";
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
            <span style={{ fontWeight: "600", color: "#0f172a" }}>
              {isNotReq && amount === 0 ? "₦0" : `₦${amount.toLocaleString()}`}
            </span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "600",
                textTransform: "capitalize",
                padding: "2px 8px",
                borderRadius: "9999px",
                background: isDone ? "#dcfce7" : isNotReq ? "#f1f5f9" : "#fef3c7",
                color: isDone ? "#15803d" : isNotReq ? "#64748b" : "#b45309",
                whiteSpace: "nowrap",
              }}
            >
              {statusLabel}
            </span>
          </div>
        );
      },
    },
    {
      header: "Cost",
      accessor: "estimatedCost.totalCost",
      sortable: true,
      render: (r) => {
        const hasQuote = Number(r.quote?.total || 0) > 0;
        const hasActual = Number(r.actualCost?.totalCost || 0) > 0;
        const displayCost = hasActual
          ? r.actualCost.totalCost
          : hasQuote
          ? r.quote.total
          : r.estimatedCost?.totalCost ?? 0;
        const payStatus = String(r.paymentStatus || "pending").toLowerCase();
        const isPaid = payStatus === "paid" || payStatus === "completed";
        const isFailed = payStatus === "failed";
        return (
          <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
            <span style={{ fontWeight: "600", color: "#0f172a" }}>
              ₦{Number(displayCost).toLocaleString()}
            </span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "600",
                textTransform: "capitalize",
                padding: "2px 8px",
                borderRadius: "9999px",
                background: isPaid ? "#dcfce7" : isFailed ? "#fee2e2" : "#fef3c7",
                color: isPaid ? "#15803d" : isFailed ? "#b91c1c" : "#b45309",
                whiteSpace: "nowrap",
              }}
            >
              {payStatus.replace(/_/g, " ")}
            </span>
          </div>
        );
      },
    },
    {
      header: "Action",
      align: "center",
      render: (r) => (
        <Link
          href={`/admin-dashboard/orders/${r._id || r.id}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            padding: "6px 12px",
            background: "#f1f5f9",
            border: "1px solid #cbd5e1",
            borderRadius: "6px",
            fontSize: "12px",
            fontWeight: "600",
            color: "#0f172a",
            textDecoration: "none",
            transition: "all 0.15s",
          }}
        >
          <Eye size={13} /> View
        </Link>
      ),
    },
  ];

  const tableFilters = [
    {
      key: "status",
      label: "All Statuses",
      options: [
        { value: "awaiting_booking_payment", label: "Awaiting Booking Payment" },
        { value: "booked", label: "Booked" },
        { value: "engineer_assigned", label: "Engineer Assigned" },
        { value: "quote_provided", label: "Quote Provided" },
        { value: "quote_accepted", label: "Quote Accepted" },
        { value: "awaiting_customer_approval", label: "Awaiting Customer Approval" },
        { value: "awaiting_parts", label: "Awaiting Parts" },
        { value: "in_progress", label: "In Progress" },
        { value: "completed", label: "Completed" },
        { value: "cancelled", label: "Cancelled" },
      ],
    },
    {
      key: "paymentStatus",
      label: "All Payments",
      options: [
        { value: "paid", label: "Paid" },
        { value: "pending", label: "Pending" },
        { value: "failed", label: "Failed" },
      ],
    },
  ];

  if (loading && repairs.length === 0) {
    return <TecNurxLoader minHeight="65vh" size="lg" />;
  }

  if (error && repairs.length === 0) {
    return (
      <div className="resolve-wrap error">
        <AlertCircle size={32} color="#ef4444" />
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header-row">
        <div className="dashboard-header">
          <h1>All Orders</h1>
          <p>Search, filter, and inspect gadget repair orders across the platform.</p>
        </div>

        <span className="admin-workspace-tag">
          <span>Repair Operations</span>
        </span>
      </div>

      {/* Hero Banner */}
      <div className="admin-hero-banner">
        <div className="admin-hero-left">
          <span className="admin-hero-pill">
            <span>●</span>
            <span>Repair Operations</span>
          </span>
          <h2 className="admin-hero-title">{repairs.length} total repair orders</h2>
          <p className="admin-hero-sub">
            Monitor active assignments, quotes, and completed device repairs.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="dashboard-cards">
        {stats.map((item) => (
          <div key={item.id} className="stat-card">
            <div>
              <span>{item.title}</span>
              <h3>{item.value}</h3>
            </div>
            {item.icon}
          </div>
        ))}
      </div>

      {/* Operations Quick Filters & Date Range */}
      <div
        className="adcard"
        style={{
          padding: "14px 18px",
          marginBottom: "18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {[
            { key: "all", label: `All (${repairs.length})` },
            { key: "unassigned", label: `Unassigned (${opsCounts.unassigned})` },
            {
              key: "awaiting_customer_approval",
              label: `Awaiting Approval (${opsCounts.awaitingApproval})`,
            },
            { key: "overdue", label: `Overdue (${opsCounts.overdue})` },
          ].map((pill) => {
            const active = opsFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setOpsFilter(pill.key)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "9999px",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  border: active ? "1px solid #0f172a" : "1px solid #cbd5e1",
                  background: active ? "#0f172a" : "#ffffff",
                  color: active ? "#ffffff" : "#334155",
                  cursor: "pointer",
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "12.5px",
            }}
          />
          <span style={{ fontSize: "12px", color: "#64748b" }}>to</span>
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "12.5px",
            }}
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
              }}
              style={{
                padding: "6px 10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Responsive Orders Table */}
      <AdminTable
        title={`All Repair Orders (${filteredRepairs.length})`}
        subtitle="Search, filter, and inspect gadget repair orders across the platform"
        columns={columns}
        data={filteredRepairs}
        filters={tableFilters}
        searchPlaceholder="Search order ID, customer, device, issue..."
        initialPageSize={10}
        emptyMessage="No repair orders matching your filter criteria."
      />
    </div>
  );
};

export default AdminOrders;
