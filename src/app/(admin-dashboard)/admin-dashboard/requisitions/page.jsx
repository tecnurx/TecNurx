"use client";

import React, { useEffect, useState } from "react";
import {
  FileSpreadsheet,
  RefreshCw,
  Clock,
  CheckCircle2,
  Banknote,
} from "lucide-react";
import { adminService } from "../../../../../services/admin/admin";
import AdminTable from "@/components/AdminTable";
import TecNurxLoader from "@/components/TecNurxLoader";
import { toast } from "@/components/CustomToast";

const STATUS_BADGES = {
  pending: { label: "Pending", bg: "#fef3c7", color: "#b45309" },
  approved: { label: "Approved", bg: "#dcfce7", color: "#15803d" },
  disbursed: { label: "Disbursed", bg: "#e0f2fe", color: "#0369a1" },
  paid: { label: "Paid", bg: "#dcfce7", color: "#15803d" },
  rejected: { label: "Rejected", bg: "#fee2e2", color: "#b91c1c" },
};

export default function AdminRequisitionsPage() {
  const [requisitions, setRequisitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRequisitions = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await adminService.getRequisitions();
      const raw =
        res?.data?.requisitions ||
        res?.requisitions ||
        (Array.isArray(res?.data) ? res.data : []);
      const list = Array.isArray(raw) ? [...raw] : [];
      list.sort((a, b) => {
        const tA = new Date(a.createdAt || a.updatedAt || 0).getTime();
        const tB = new Date(b.createdAt || b.updatedAt || 0).getTime();
        return tB - tA;
      });
      setRequisitions(list);
    } catch (err) {
      if (err?.response?.status === 404) {
        setRequisitions([]);
      } else {
        console.error("Failed to load requisitions:", err);
        toast.error(
          err?.response?.data?.message || "Failed to load requisitions."
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequisitions();
  }, []);

  const totalAmount = requisitions.reduce(
    (sum, item) => sum + Number(item.amount || item.totalAmount || 0),
    0
  );

  const stats = [
    {
      id: "total",
      title: "Total Requisitions",
      value: requisitions.length,
      icon: <FileSpreadsheet size={22} />,
    },
    {
      id: "pending",
      title: "Pending",
      value: requisitions.filter(
        (r) => String(r.status || "").toLowerCase() === "pending"
      ).length,
      icon: <Clock size={22} />,
    },
    {
      id: "approved",
      title: "Approved / Paid",
      value: requisitions.filter((r) =>
        ["approved", "disbursed", "paid"].includes(
          String(r.status || "").toLowerCase()
        )
      ).length,
      icon: <CheckCircle2 size={22} />,
    },
    {
      id: "amount",
      title: "Total Amount",
      value: `₦${totalAmount.toLocaleString()}`,
      icon: <Banknote size={22} />,
    },
  ];

  const columns = [
    {
      header: "Reference",
      accessor: (r) => r.reference || r.requisitionNumber || r._id || "—",
      sortable: true,
      render: (r) => (
        <span style={{ fontWeight: 600, color: "#0f172a" }}>
          {r.reference || r.requisitionNumber || r._id?.slice(-8) || "—"}
        </span>
      ),
    },
    {
      header: "Title / Purpose",
      accessor: (r) => r.title || r.purpose || r.description || "—",
      sortable: true,
    },
    {
      header: "Requested By",
      accessor: (r) =>
        r.requestedBy?.name ||
        `${r.requestedBy?.fname || ""} ${r.requestedBy?.lname || ""}`.trim() ||
        r.staffName ||
        r.engineerName ||
        "—",
      sortable: true,
    },
    {
      header: "Amount",
      accessor: (r) => Number(r.amount || r.totalAmount || 0),
      sortable: true,
      render: (r) => (
        <span style={{ fontWeight: 600, color: "#0f172a" }}>
          ₦{Number(r.amount || r.totalAmount || 0).toLocaleString()}
        </span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      sortable: true,
      render: (r) => {
        const key = String(r.status || "pending").toLowerCase();
        const badge = STATUS_BADGES[key] || {
          label: key.replace(/_/g, " "),
          bg: "#f1f5f9",
          color: "#475569",
        };
        return (
          <span
            style={{
              display: "inline-block",
              padding: "4px 10px",
              borderRadius: "9999px",
              fontSize: "12px",
              fontWeight: 600,
              background: badge.bg,
              color: badge.color,
              textTransform: "capitalize",
            }}
          >
            {badge.label}
          </span>
        );
      },
    },
    {
      header: "Date",
      accessor: "createdAt",
      sortable: true,
      render: (r) =>
        r.createdAt
          ? new Date(r.createdAt).toLocaleDateString("en-NG", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : "—",
    },
  ];

  if (loading) {
    return <TecNurxLoader minHeight="65vh" size="lg" />;
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-header-row" style={{ alignItems: "center" }}>
        <div className="dashboard-header">
          <h1 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FileSpreadsheet size={24} />
            <span>Requisitions</span>
          </h1>
          <p>Review and track financial requisitions and disbursement requests.</p>
        </div>

        <button
          type="button"
          onClick={() => fetchRequisitions(true)}
          disabled={refreshing}
          className="admin-btn-outline"
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      <div className="dashboard-cards">
        {stats.map((stat) => (
          <div className="stat-card" key={stat.id}>
            <div>
              <span>{stat.title}</span>
              <h3>{stat.value}</h3>
            </div>
            {stat.icon}
          </div>
        ))}
      </div>

      <AdminTable
        title="Requisition Requests"
        subtitle={`${requisitions.length} total requisition${requisitions.length === 1 ? "" : "s"}`}
        columns={columns}
        data={requisitions}
        loading={refreshing}
        searchPlaceholder="Search by reference, title, or requester..."
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "disbursed", label: "Disbursed" },
              { value: "paid", label: "Paid" },
              { value: "rejected", label: "Rejected" },
            ],
          },
        ]}
        emptyMessage="No requisitions found."
      />
    </div>
  );
}
