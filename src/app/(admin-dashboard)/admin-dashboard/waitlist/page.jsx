"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ClipboardList,
  RefreshCw,
  Shield,
  CreditCard,
  ShoppingBag,
  Users,
} from "lucide-react";
import { adminService } from "../../../../../services/admin/admin";
import AdminTable from "@/components/AdminTable";
import TecNurxLoader from "@/components/TecNurxLoader";
import { toast } from "@/components/CustomToast";

const SERVICE_LABELS = {
  gadget_insurance: { label: "Gadget Insurance", bg: "#e0f2fe", color: "#0369a1" },
  gadget_sales: { label: "Gadget Sales", bg: "#ede9fe", color: "#6d28d9" },
  pay_later: { label: "Pay Later (BNPL)", bg: "#fef3c7", color: "#b45309" },
  buy_sell: { label: "Buy & Sell Devices", bg: "#ede9fe", color: "#6d28d9" },
  business_solutions: { label: "Business Solutions", bg: "#dcfce7", color: "#15803d" },
  ghana_launch: { label: "Ghana Launch", bg: "#fce7f3", color: "#be185d" },
};

const formatServiceBadge = (service) => {
  const key = String(service || "").toLowerCase().trim();
  if (SERVICE_LABELS[key]) return SERVICE_LABELS[key];
  return {
    label: key ? key.replace(/_/g, " ") : "General",
    bg: "#f1f5f9",
    color: "#475569",
  };
};

export default function AdminWaitlistPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const fetchWaitlist = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setFetchError(null);

      let res = await adminService.getWaitlist();
      if (typeof res === "string") {
        try {
          res = JSON.parse(res);
        } catch {
          res = {};
        }
      }
      const extractList = (payload) => {
        if (!payload) return [];
        if (Array.isArray(payload)) return payload;
        if (Array.isArray(payload.data)) return payload.data;
        if (Array.isArray(payload.data?.data)) return payload.data.data;
        if (Array.isArray(payload.data?.waitlist)) return payload.data.waitlist;
        if (Array.isArray(payload.data?.entries)) return payload.data.entries;
        if (Array.isArray(payload.data?.subscribers)) return payload.data.subscribers;
        if (Array.isArray(payload.waitlist)) return payload.waitlist;
        if (Array.isArray(payload.entries)) return payload.entries;
        if (Array.isArray(payload.subscribers)) return payload.subscribers;
        return [];
      };
      const raw = extractList(res);
      console.info("[Waitlist] fetched:", {
        count: raw.length,
        status: res?.status,
        results: res?.results,
      });

      const list = Array.isArray(raw) ? [...raw] : [];
      list.sort((a, b) => {
        const tA = new Date(a.createdAt || a.updatedAt || 0).getTime();
        const tB = new Date(b.createdAt || b.updatedAt || 0).getTime();
        return tB - tA;
      });
      setEntries(list);
    } catch (err) {
      console.error("Failed to load waitlist:", err);
      const msg =
        err?.response?.data?.message ||
        (err?.response?.status === 403
          ? "Access denied (403). Ensure waitlist:read permission is seeded and granted to your role."
          : "Failed to load waitlist.");
      setFetchError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWaitlist();
  }, []);

  const serviceOptions = useMemo(() => {
    const seen = new Set(Object.keys(SERVICE_LABELS));
    entries.forEach((item) => {
      if (item.service) seen.add(String(item.service).toLowerCase().trim());
    });
    return Array.from(seen).map((val) => ({
      value: val,
      label: formatServiceBadge(val).label,
    }));
  }, [entries]);

  const stats = [
    {
      id: "total",
      title: "Total Waitlist",
      value: entries.length,
      icon: <Users size={22} />,
    },
    {
      id: "insurance",
      title: "Gadget Insurance",
      value: entries.filter((e) => e.service === "gadget_insurance").length,
      icon: <Shield size={22} />,
    },
    // {
    //   id: "pay_later",
    //   title: "Pay Later (BNPL)",
    //   value: entries.filter((e) => e.service === "pay_later").length,
    //   icon: <CreditCard size={22} />,
    // },
    {
      id: "buy_sell",
      title: "Gadget Sales",
      value: entries.filter(
        (e) => e.service === "gadget_sales" || e.service === "buy_sell"
      ).length,
      icon: <ShoppingBag size={22} />,
    },
  ];

  const columns = [
    {
      header: "Name",
      accessor: (row) =>
        `${row.firstName || ""} ${row.lastName || ""}`.trim() ||
        row.name ||
        "—",
      sortable: true,
      render: (row) => {
        const fullName =
          `${row.firstName || ""} ${row.lastName || ""}`.trim() ||
          row.name ||
          "—";
        return (
          <span style={{ fontWeight: 600, color: "#0f172a" }}>{fullName}</span>
        );
      },
    },
    {
      header: "Email",
      accessor: "email",
      sortable: true,
      render: (row) => (
        <span style={{ color: "#334155" }}>{row.email || "—"}</span>
      ),
    },
    {
      header: "Phone",
      accessor: "phone",
      render: (row) => row.phone || row.phoneNumber || "—",
    },
    {
      header: "Service",
      accessor: "service",
      sortable: true,
      render: (row) => {
        const badge = formatServiceBadge(row.service);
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
      header: "Consent",
      accessor: "consent",
      render: (row) => {
        if (row.consent === true) {
          return (
            <span
              style={{
                display: "inline-block",
                padding: "3px 9px",
                borderRadius: "9999px",
                fontSize: "12px",
                fontWeight: 600,
                background: "#dcfce7",
                color: "#15803d",
              }}
            >
              Yes
            </span>
          );
        }
        if (row.consent === false) {
          return (
            <span
              style={{
                display: "inline-block",
                padding: "3px 9px",
                borderRadius: "9999px",
                fontSize: "12px",
                fontWeight: 600,
                background: "#fee2e2",
                color: "#b91c1c",
              }}
            >
              No
            </span>
          );
        }
        return <span style={{ color: "#94a3b8", fontSize: "12px" }}>—</span>;
      },
    },
    {
      header: "Joined",
      accessor: "createdAt",
      sortable: true,
      render: (row) =>
        row.createdAt
          ? new Date(row.createdAt).toLocaleDateString("en-NG", {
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
            <ClipboardList size={24} />
            <span>Waitlist</span>
          </h1>
          <p>View all users who joined the launch waitlist across services.</p>
        </div>

        <button
          type="button"
          onClick={() => fetchWaitlist(true)}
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

      {fetchError && (
        <div
          style={{
            marginBottom: "16px",
            padding: "12px 16px",
            borderRadius: "10px",
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#b91c1c",
            fontSize: "13.5px",
            fontWeight: 500,
          }}
        >
          {fetchError}
        </div>
      )}

      <AdminTable
        title="Waitlist Entries"
        subtitle={`${entries.length} total subscriber${entries.length === 1 ? "" : "s"}`}
        columns={columns}
        data={entries}
        loading={refreshing}
        searchPlaceholder="Search by name, email, phone, or service..."
        searchKeys={["firstName", "lastName", "name", "email", "phone", "service"]}
        filters={[
          {
            key: "service",
            label: "Service",
            options: serviceOptions,
          },
        ]}
        emptyMessage="No waitlist entries found."
      />
    </div>
  );
}
