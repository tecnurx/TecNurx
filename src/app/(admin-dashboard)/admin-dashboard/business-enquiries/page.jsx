"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Building2, Search, RefreshCw, X, Loader2, ExternalLink } from "lucide-react";
import { adminService } from "../../../../../services/admin/admin";
import TecNurxLoader from "@/components/TecNurxLoader";
import { toast } from "@/components/CustomToast";

const ENQUIRY_STAGES = [
  { value: "NEW_ENQUIRY", label: "New Enquiry", bg: "#fef3c7", color: "#92400e" },
  { value: "CONTACTED", label: "Contacted", bg: "#e0f2fe", color: "#075985" },
  { value: "DEMO_SCHEDULED", label: "Demo Scheduled", bg: "#ede9fe", color: "#5b21b6" },
  { value: "DEMO_COMPLETED", label: "Demo Completed", bg: "#e0e7ff", color: "#3730a3" },
  { value: "PROPOSAL_SENT", label: "Proposal Sent", bg: "#fae8ff", color: "#86198f" },
  { value: "AGREEMENT_SIGNED", label: "Agreement Signed", bg: "#ccfbf1", color: "#115e59" },
  { value: "ONBOARDED", label: "Onboarded", bg: "#dcfce7", color: "#166534" },
  { value: "CLOSED_NOT_PROCEEDING", label: "Closed / Not Proceeding", bg: "#f1f5f9", color: "#475569" },
];

const getStageMeta = (stage) => {
  const key = String(stage || "NEW_ENQUIRY").toUpperCase();
  return (
    ENQUIRY_STAGES.find((s) => s.value === key) || {
      value: key,
      label: key.replace(/_/g, " "),
      bg: "#f1f5f9",
      color: "#475569",
    }
  );
};

export default function AdminBusinessEnquiriesPage() {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(null);
  const PAGE_SIZE = 10;

  // Modal state
  const [selectedEnquiry, setSelectedEnquiry] = useState(null);
  const [nextStage, setNextStage] = useState("NEW_ENQUIRY");
  const [internalNotes, setInternalNotes] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const fetchEnquiries = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const params = { page, limit: PAGE_SIZE };
      if (statusFilter !== "ALL") params.status = statusFilter;
      const res = await adminService.getBusinessEnquiries(params);
      const list =
        res?.data?.enquiries ||
        res?.data?.businessEnquiries ||
        res?.enquiries ||
        res?.businessEnquiries ||
        (Array.isArray(res?.data) ? res.data : []);
      const safeList = Array.isArray(list) ? list : [];
      setEnquiries(safeList);
      const serverTotal =
        res?.totalCount ??
        res?.total ??
        res?.pagination?.total ??
        res?.data?.totalCount ??
        null;
      setTotalCount(typeof serverTotal === "number" ? serverTotal : null);
    } catch (err) {
      console.error("Failed to fetch business enquiries:", err);
      toast.error(
        err?.response?.data?.message || "Failed to load business enquiries."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEnquiries();
  }, [statusFilter, page]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, searchQuery]);

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return enquiries;
    return enquiries.filter((item) => {
      const text = [
        item.companyName,
        item.industry,
        item.state,
        item.contactName,
        item.jobTitle,
        item.workEmail,
        item.phone,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return text.includes(q);
    });
  }, [enquiries, searchQuery]);

  const isServerPaginated =
    !searchQuery.trim() &&
    typeof totalCount === "number" &&
    totalCount > enquiries.length &&
    enquiries.length <= PAGE_SIZE;

  const effectiveTotal = isServerPaginated ? totalCount : filteredEnquiries.length;
  const totalPages = Math.max(1, Math.ceil(effectiveTotal / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedEnquiries = useMemo(() => {
    if (isServerPaginated) return enquiries;
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredEnquiries.slice(start, start + PAGE_SIZE);
  }, [isServerPaginated, enquiries, filteredEnquiries, safePage]);
  const stats = useMemo(() => {
    const total = typeof totalCount === "number" ? totalCount : enquiries.length;
    const newCount = enquiries.filter(
      (e) => (e.status || "NEW_ENQUIRY").toUpperCase() === "NEW_ENQUIRY"
    ).length;
    const demoCount = enquiries.filter((e) =>
      ["DEMO_SCHEDULED", "DEMO_COMPLETED"].includes(
        (e.status || "").toUpperCase()
      )
    ).length;
    const onboardedCount = enquiries.filter(
      (e) => (e.status || "").toUpperCase() === "ONBOARDED"
    ).length;
    return { total, newCount, demoCount, onboardedCount };
  }, [enquiries]);

  const openManageModal = (item) => {
    setSelectedEnquiry(item);
    setNextStage((item.status || "NEW_ENQUIRY").toUpperCase());
    setInternalNotes(item.internalNotes || item.notes || "");
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!selectedEnquiry) return;
    const id = selectedEnquiry._id || selectedEnquiry.id;
    try {
      setSavingStatus(true);
      await adminService.updateBusinessEnquiryStatus(id, {
        status: nextStage,
        ...(internalNotes.trim()
          ? { internalNotes: internalNotes.trim(), notes: internalNotes.trim() }
          : {}),
      });
      toast.success("Enquiry pipeline stage updated!");
      setEnquiries((prev) =>
        prev.map((item) =>
          (item._id || item.id) === id
            ? {
                ...item,
                status: nextStage,
                internalNotes: internalNotes.trim(),
                notes: internalNotes.trim(),
              }
            : item
        )
      );
      setSelectedEnquiry(null);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not update enquiry status."
      );
    } finally {
      setSavingStatus(false);
    }
  };

  if (loading) {
    return <TecNurxLoader minHeight="65vh" size="lg" />;
  }

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <div
        className="dashboard-header-row"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "20px",
        }}
      >
        <div>
          <h1 style={{ margin: "0 0 4px", fontSize: "26px", fontWeight: 800, color: "#0f172a" }}>
            Business Enquiries
          </h1>
          <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>
            Track B2B demo requests and manage the 8-stage onboarding pipeline.
          </p>
        </div>

        <button
          type="button"
          className="admin-btn-outline"
          disabled={refreshing}
          onClick={() => fetchEnquiries(true)}
          style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
        >
          <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
          <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Summary Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        {[
          { label: "Total Enquiries", value: stats.total },
          { label: "New Enquiries", value: stats.newCount },
          { label: "Demos (Scheduled / Done)", value: stats.demoCount },
          { label: "Onboarded", value: stats.onboardedCount },
        ].map((stat) => (
          <div key={stat.label} className="adcard" style={{ padding: "18px 20px" }}>
            <div style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 600 }}>
              {stat.label}
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 800,
                color: "#0f172a",
                marginTop: "6px",
              }}
            >
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div
        className="adcard"
        style={{
          padding: "16px 20px",
          marginBottom: "20px",
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            position: "relative",
            flex: "1 1 260px",
            maxWidth: "420px",
          }}
        >
          <Search
            size={16}
            style={{
              position: "absolute",
              left: "12px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "#94a3b8",
            }}
          />
          <input
            type="text"
            placeholder="Search company, contact, email, state..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "9px 12px 9px 36px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "13.5px",
            }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: "9px 14px",
            borderRadius: "10px",
            border: "1px solid #cbd5e1",
            fontSize: "13.5px",
            fontWeight: 600,
            backgroundColor: "#ffffff",
          }}
        >
          <option value="ALL">All Stages</option>
          {ENQUIRY_STAGES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {/* Enquiries List */}
      <div className="adcard" style={{ padding: "20px" }}>
        {filteredEnquiries.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 16px", color: "#64748b" }}>
            <Building2 size={36} style={{ margin: "0 auto 10px", opacity: 0.5 }} />
            <p style={{ margin: 0, fontWeight: 600 }}>No business enquiries found.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "780px" }}>
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid #e2e8f0",
                    textAlign: "left",
                    fontSize: "12px",
                    textTransform: "uppercase",
                    color: "#64748b",
                  }}
                >
                  <th style={{ padding: "10px 12px" }}>Company</th>
                  <th style={{ padding: "10px 12px" }}>Contact</th>
                  <th style={{ padding: "10px 12px" }}>Devices &amp; Services</th>
                  <th style={{ padding: "10px 12px" }}>Stage</th>
                  <th style={{ padding: "10px 12px" }}>Submitted</th>
                  <th style={{ padding: "10px 12px", textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedEnquiries.map((item) => {
                  const id = item._id || item.id;
                  const meta = getStageMeta(item.status);
                  const services = Array.isArray(item.servicesOfInterest)
                    ? item.servicesOfInterest
                    : [];
                  return (
                    <tr
                      key={id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        fontSize: "13.5px",
                      }}
                    >
                      <td style={{ padding: "14px 12px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>
                          {item.companyName || "—"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                          {[item.industry, item.state].filter(Boolean).join(" · ") || "—"}
                        </div>
                        {item.website && (
                          <a
                            href={
                              item.website.startsWith("http")
                                ? item.website
                                : `https://${item.website}`
                            }
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "12px",
                              color: "#2563eb",
                              marginTop: "4px",
                            }}
                          >
                            <span>{item.website}</span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </td>

                      <td style={{ padding: "14px 12px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>
                          {item.contactName || "—"}
                          {item.jobTitle ? ` · ${item.jobTitle}` : ""}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                          {item.workEmail || "—"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>
                          {item.phone || "—"}
                        </div>
                      </td>

                      <td style={{ padding: "14px 12px", verticalAlign: "top" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>
                          {item.deviceCount ? `${item.deviceCount} devices` : "—"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "3px" }}>
                          {services.length > 0
                            ? services
                                .map((s) => String(s).replace(/_/g, " "))
                                .join(", ")
                            : "—"}
                        </div>
                      </td>

                      <td style={{ padding: "14px 12px", verticalAlign: "top" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 10px",
                            borderRadius: "9999px",
                            fontSize: "12px",
                            fontWeight: 700,
                            background: meta.bg,
                            color: meta.color,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {meta.label}
                        </span>
                      </td>

                      <td
                        style={{
                          padding: "14px 12px",
                          verticalAlign: "top",
                          color: "#64748b",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>

                      <td style={{ padding: "14px 12px", textAlign: "right", verticalAlign: "top" }}>
                        <button
                          type="button"
                          onClick={() => openManageModal(item)}
                          className="admin-btn-outline"
                          style={{ padding: "6px 12px", fontSize: "12.5px" }}
                        >
                          Update stage
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {effectiveTotal > 0 && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              flexWrap: "wrap",
              marginTop: "16px",
              paddingTop: "14px",
              borderTop: "1px solid #e2e8f0",
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            <span>
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, effectiveTotal)} of {effectiveTotal}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                className="admin-btn-outline"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ padding: "6px 12px", fontSize: "12.5px" }}
              >
                Previous
              </button>
              <span style={{ fontWeight: 600, color: "#0f172a" }}>
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="admin-btn-outline"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{ padding: "6px 12px", fontSize: "12.5px" }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Stage Update Modal */}
      {selectedEnquiry && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
          onClick={() => !savingStatus && setSelectedEnquiry(null)}
        >
          <div
            className="adcard"
            style={{ width: "100%", maxWidth: "460px", padding: "24px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "16px",
              }}
            >
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 800 }}>
                  {selectedEnquiry.companyName}
                </h2>
                <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                  {selectedEnquiry.contactName} · {selectedEnquiry.workEmail}
                </p>
              </div>
              <button
                type="button"
                disabled={savingStatus}
                onClick={() => setSelectedEnquiry(null)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveStatus} style={{ display: "grid", gap: "14px" }}>
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 700,
                    marginBottom: "6px",
                  }}
                >
                  Pipeline Stage
                </label>
                <select
                  value={nextStage}
                  onChange={(e) => setNextStage(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "14px",
                    fontWeight: 600,
                  }}
                >
                  {ENQUIRY_STAGES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 700,
                    marginBottom: "6px",
                  }}
                >
                  Internal Notes (optional)
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Demo date, follow-up notes, pricing shared..."
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13.5px",
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  className="admin-btn-outline"
                  disabled={savingStatus}
                  onClick={() => setSelectedEnquiry(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn-yellow"
                  disabled={savingStatus}
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                >
                  {savingStatus && <Loader2 size={14} className="animate-spin" />}
                  <span>{savingStatus ? "Saving..." : "Save Stage"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
