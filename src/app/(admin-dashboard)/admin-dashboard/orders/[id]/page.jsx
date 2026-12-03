"use client";
import TecNurxLoader from "@/components/TecNurxLoader";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { adminService } from "../../../../../../services/admin/admin";
import { useStaffPermissions } from "../../../../../../config/adminPermissions";
import {
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  User,
  Wrench,
  Smartphone,
  ShieldAlert,
  MapPin,
  CheckCircle2,
  Navigation,
  Star,
  Phone,
  Mail,
  Award,
  ExternalLink,
  Check,
  Clock,
} from "lucide-react";
import { toast } from "@/components/CustomToast";

export default function OrderDetails() {
  const { id } = useParams();
  const router = useRouter();
  const { can } = useStaffPermissions();
  const canAssign = can("repairs:assign");
  const canManageQuote = can("repairs:manage");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [availableData, setAvailableData] = useState(null);
  const [repairDetails, setRepairDetails] = useState(null);
  const [trackData, setTrackData] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [selectedEngineerId, setSelectedEngineerId] = useState("");
  const [reassignReason, setReassignReason] = useState("");

  const [reassigning, setReassigning] = useState(false);
  const [reassignSuccess, setReassignSuccess] = useState("");
  const [quotePreview, setQuotePreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [sendingQuote, setSendingQuote] = useState(false);
  const [overridePrice, setOverridePrice] = useState("");
  const [overrideReason, setOverrideReason] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      setReassignSuccess("");

      const [availRes, detailsRes, timelineRes] = await Promise.allSettled([
        adminService.getAvailableEngineersForRepair(id),
        adminService.getRepairById(id),
        adminService.getRepairTimeline(id),
      ]);

      if (availRes.status === "fulfilled") {
        const data = availRes.value?.data || availRes.value || {};
        setAvailableData(data);
        const engList = Array.isArray(data.engineers) ? data.engineers : [];
        setEngineers(engList);
      } else {
        throw availRes.reason;
      }

      if (detailsRes.status === "fulfilled") {
        const rData =
          detailsRes.value?.data?.repair ||
          detailsRes.value?.repair ||
          detailsRes.value?.data ||
          detailsRes.value;
        setRepairDetails(rData);
      }

      if (timelineRes.status === "fulfilled") {
        const tlData = timelineRes.value?.data || timelineRes.value || null;
        setTrackData(tlData);
      }
    } catch (err) {
      console.error("Failed to load order details:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load repair details and available engineers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const handlePreviewQuote = async () => {
    try {
      setPreviewLoading(true);
      const res = await adminService.previewRepairQuote(id);
      const preview = res?.data || res;
      setQuotePreview(preview);
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not preview quote markup."
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSendAdminQuote = async () => {
    const trimmedPrice = String(overridePrice).trim();
    const hasOverride = trimmedPrice !== "" && Number(trimmedPrice) > 0;
    if (hasOverride && !overrideReason.trim()) {
      toast.error("An override reason is required when setting a custom price.");
      return;
    }
    try {
      setSendingQuote(true);
      const payload = hasOverride
        ? {
            customerPrice: Number(trimmedPrice),
            overrideReason: overrideReason.trim(),
          }
        : {};
      await adminService.sendRepairQuote(id, payload);
      toast.success("Quote sent to customer!");
      setOverridePrice("");
      setOverrideReason("");
      setQuotePreview(null);
      await fetchData();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to send quote to customer."
      );
    } finally {
      setSendingQuote(false);
    }
  };

  const handleReassign = async (engineerIdToAssign) => {
    const targetId = engineerIdToAssign || selectedEngineerId;
    if (!targetId) {
      toast.error("Please select an engineer to assign.");
      return;
    }
    if (!reassignReason.trim()) {
      toast.error("Please provide a reason for reassignment.");
      return;
    }

    try {
      setReassigning(true);
      setReassignSuccess("");

      await adminService.reassignRepair(id, targetId, reassignReason.trim());
      const successMsg = "Engineer successfully reassigned to this repair!";
      setReassignSuccess(successMsg);
      toast.success(successMsg);

      await fetchData();
      setSelectedEngineerId("");
      setReassignReason("");
    } catch (err) {
      const errMsg =
        err.response?.data?.message || err.message || "Failed to reassign repair.";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setReassigning(false);
    }
  };

  const trackSteps = useMemo(() => {
    const createdAtTime = repairDetails?.createdAt
      ? new Date(repairDetails.createdAt).getTime()
      : Date.now();
    const formatStepTime = (dateVal, offsetMins = 0) => {
      const d = dateVal ? new Date(dateVal) : new Date(createdAtTime + offsetMins * 60000);
      if (isNaN(d.getTime())) return null;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    };

    if (trackData?.timeline && Array.isArray(trackData.timeline) && trackData.timeline.length > 0) {
      return trackData.timeline.map((item, idx) => {
        const isCompleted = Boolean(item.completed);
        const isActive =
          !isCompleted && (idx === 0 || trackData.timeline[idx - 1]?.completed);

        let actionNote = null;
        if (isActive) {
          if (item.status === "quote_provided" || item.status === "quote_ready") {
            actionNote = "Awaiting customer quote approval";
          } else if (item.status === "pending_quote") {
            actionNote = "Assessment in progress";
          } else if (item.status === "scheduled") {
            actionNote = "Scheduling repair logistics";
          } else if (item.status === "engineer_assigned") {
            actionNote = "Engineer assigned to device";
          } else if (item.status === "in_progress") {
            actionNote = "Repair in progress";
          }
        }

        return {
          id: item.stage || item.status || String(idx + 1),
          label:
            item.label ||
            (item.status ? item.status.replace(/_/g, " ") : `Step ${idx + 1}`),
          completed: isCompleted,
          isActive,
          date: isCompleted
            ? formatStepTime(item.completedAt || item.timestamp || item.date, idx * 60)
            : null,
          actionNote: actionNote || item.note || null,
        };
      });
    }

    const status = (repairDetails?.status || "pending_quote").toLowerCase();
    let completedCount = 1;
    if (status === "completed" || status === "delivered") completedCount = 6;
    else if (status === "in_progress" || status === "in_repair" || status === "awaiting_parts") completedCount = 5;
    else if (status === "paid" || status === "payment_completed") completedCount = 4;
    else if (
      status === "quote_ready" ||
      status === "quote_provided" ||
      status === "awaiting_approval" ||
      status === "diagnosing" ||
      status === "inspected"
    ) {
      completedCount = 3;
    } else if (status === "scheduled" || status === "engineer_assigned") {
      completedCount = 2;
    }

    const stepDefs = [
      { id: "1", label: "Order placed", offsetMins: 0 },
      { id: "2", label: "Engineer assigned", offsetMins: 5 },
      { id: "3", label: "Diagnosis & quote", offsetMins: 1440 },
      { id: "4", label: "Payment", offsetMins: null },
      { id: "5", label: "Repair in progress", offsetMins: null },
      { id: "6", label: "Completed", offsetMins: null },
    ];

    return stepDefs.map((step, idx) => {
      const isCompleted = idx < completedCount;
      const isActive = idx === completedCount;
      return {
        id: step.id,
        label: step.label,
        completed: isCompleted,
        isActive,
        date:
          isCompleted && step.offsetMins !== null
            ? formatStepTime(null, step.offsetMins)
            : null,
        actionNote: isActive ? `Current stage: ${step.label}` : null,
      };
    });
  }, [trackData, repairDetails]);

  if (loading) {
    return <TecNurxLoader minHeight="65vh" size="lg" />;
  }

  if (error && !availableData) {
    return (
      <div className="resolve-wrap error" style={{ padding: "40px", textAlign: "center" }}>
        <AlertCircle size={36} color="#ef4444" style={{ marginBottom: "12px" }} />
        <p style={{ color: "#ef4444", fontWeight: "600" }}>{error}</p>
        <button
          onClick={fetchData}
          style={{
            padding: "8px 20px",
            marginTop: "16px",
            cursor: "pointer",
            background: "#0f172a",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            fontWeight: "600",
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  const serviceLocation = availableData?.serviceLocation || repairDetails?.serviceLocation || {};
  const coordinates = serviceLocation?.location?.coordinates; // [longitude, latitude]
  const hasCoordinates = Array.isArray(coordinates) && coordinates.length === 2;
  const mapsUrl = hasCoordinates
    ? `https://www.google.com/maps/search/?api=1&query=${coordinates[1]},${coordinates[0]}`
    : serviceLocation?.formattedAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        serviceLocation.formattedAddress
      )}`
    : null;

  return (
    <div className="admin-dashboard">
      {/* Top Navigation */}
      <div className="dashboard-header-row" style={{ alignItems: "center" }}>
        <button
          type="button"
          onClick={() => router.back()}
          className="admin-btn-outline"
        >
          <ArrowLeft size={16} /> Back to Orders
        </button>

        <span className="admin-workspace-tag">
          <span>Order Inspection</span>
        </span>
      </div>

      {/* Pitch-Black Hero Banner */}
      <div className="admin-hero-banner">
        <div className="admin-hero-left">
          <span className="admin-hero-pill" style={{ textTransform: "capitalize" }}>
            <span>●</span>
            <span>
              {repairDetails?.status
                ? repairDetails.status.replace(/_/g, " ")
                : "Repair Order"}
            </span>
          </span>
          <h1 className="admin-hero-title">
            {repairDetails?.device?.brand
              ? `${repairDetails.device.brand.toUpperCase()} ${repairDetails.device.model || ""}`.trim()
              : `Repair Order #${id?.slice(-8)?.toUpperCase() || id}`}
          </h1>
          <p className="admin-hero-sub">
            {repairDetails?.bookingReference
              ? repairDetails.bookingReference
              : `Order #${id?.slice(-8)?.toUpperCase() || id}`}
            {repairDetails?.issueCategory
              ? ` · ${repairDetails.issueCategory.replace(/_/g, " ")}`
              : ""}
            {serviceLocation?.type ? ` · ${serviceLocation.type.toUpperCase()}` : ""}
          </p>
        </div>
      </div>

      {/* Success Notification */}
      {reassignSuccess && (
        <div
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            fontWeight: "500",
            border: "1px solid #bbf7d0",
          }}
        >
          <CheckCircle2 size={18} /> {reassignSuccess}
        </div>
      )}

      {/* Error Notification */}
      {error && availableData && (
        <div
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            fontSize: "14px",
            border: "1px solid #fecaca",
          }}
        >
          <AlertCircle size={18} /> {error}
        </div>
      )}

      {/* 2-Column Responsive Layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))",
          gap: "24px",
          alignItems: "start",
        }}
      >
        {/* Left Column: Progress Timeline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div className="adcard">
            <h2
              style={{
                fontSize: "18px",
                fontWeight: "700",
                margin: "0 0 22px",
                color: "#0f172a",
                letterSpacing: "-0.01em",
              }}
            >
              Progress
            </h2>

            <div className="timeline-container">
              {trackSteps.map((step, idx) => {
                let rowClass = "upcoming";
                if (step.completed) rowClass = "completed";
                if (step.isActive) rowClass = "active";

                return (
                  <div key={step.id} className={`timeline-step-row ${rowClass}`}>
                    <div className="timeline-step-indicator">
                      <div className="timeline-circle">
                        {step.completed && (
                          <Check size={12} strokeWidth={3} color="#ffffff" />
                        )}
                        {step.isActive && <span className="timeline-active-dot" />}
                      </div>
                      {idx < trackSteps.length - 1 && (
                        <div className="timeline-connecting-line" />
                      )}
                    </div>

                    <div className="timeline-step-content">
                      <h3 className="timeline-step-label">{step.label}</h3>
                      {step.date && (
                        <p className="timeline-step-time">{step.date}</p>
                      )}
                      {step.actionNote && (
                        <p className="timeline-step-action-note">{step.actionNote}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Order Details, Service Location & Available Engineers */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Repair Details Card (If available) */}
          {repairDetails && (
            <div className="adcard">
              <h2
                style={{
                  fontSize: "17px",
                  fontWeight: "600",
                  marginBottom: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#0f172a",
                }}
              >
                <Smartphone size={20} color="#3b82f6" /> Gadget & Order Information
              </h2>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                <div>
                  <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Device</p>
                  <p style={{ margin: 0, fontWeight: "600", color: "#1e293b" }}>
                    {repairDetails.device?.brand || ""} {repairDetails.device?.model || "Device Details Not Specified"}
                  </p>
                </div>

                <div>
                  <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Issue Category</p>
                  <p style={{ margin: 0, fontWeight: "600", color: "#1e293b", textTransform: "capitalize" }}>
                    {repairDetails.issueCategory ? repairDetails.issueCategory.replace(/_/g, " ") : "General Repair"}
                  </p>
                </div>

                {repairDetails.issueDescription && (
                  <div style={{ gridColumn: "span 2" }}>
                    <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Issue Description</p>
                    <p style={{ margin: 0, fontSize: "14px", color: "#334155" }}>
                      {repairDetails.issueDescription}
                    </p>
                  </div>
                )}

                {repairDetails.customer && (
                  <div>
                    <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Customer</p>
                    <p style={{ margin: 0, fontWeight: "500", color: "#1e293b" }}>
                      {repairDetails.customer.fname} {repairDetails.customer.lname}
                    </p>
                    <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                      {repairDetails.customer.phoneNumber || repairDetails.customer.email}
                    </p>
                  </div>
                )}

                {repairDetails.engineer && (
                  <div>
                    <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Assigned Engineer</p>
                    <p style={{ margin: 0, fontWeight: "500", color: "#1e293b" }}>
                      {repairDetails.engineer.name ||
                        `${repairDetails.engineer.fname || ""} ${repairDetails.engineer.lname || ""}`.trim() ||
                        "Currently Assigned"}
                    </p>
                    <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                      {repairDetails.engineer.phoneNumber || repairDetails.engineer.email}
                    </p>
                  </div>
                )}

                <div>
                  <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>
                    {repairDetails.actualCost?.totalCost > 0
                      ? "Actual Cost"
                      : repairDetails.quote?.total > 0
                      ? "Quoted Total"
                      : repairDetails.bookingCharge?.total > 0
                      ? "Booking Charge"
                      : "Estimated Cost"}
                  </p>
                  <p style={{ margin: 0, fontWeight: "700", color: "#0f172a" }}>
                    ₦{Number(
                      (repairDetails.actualCost?.totalCost > 0 ? repairDetails.actualCost.totalCost : null) ??
                        (repairDetails.quote?.total > 0 ? repairDetails.quote.total : null) ??
                        (repairDetails.bookingCharge?.total > 0 ? repairDetails.bookingCharge.total : null) ??
                        repairDetails.estimatedCost?.totalCost ??
                        0
                    ).toLocaleString()}
                  </p>
                  {repairDetails.bookingCharge?.total > 0 && (
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#64748b" }}>
                      Pickup: ₦{Number(repairDetails.bookingCharge.deliveryFee || 0).toLocaleString()} · Return: ₦{Number(repairDetails.bookingCharge.returnFee || 0).toLocaleString()} · Diagnostic: ₦{Number(repairDetails.bookingCharge.diagnosticFee || 0).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Diagnostic & Quote Markup Card */}
          {(repairDetails?.diagnosticReport || repairDetails?.quote?.total > 0) && (
            <div className="adcard">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "14px",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <h2 style={{ fontSize: "17px", fontWeight: "600", margin: 0, color: "#0f172a" }}>
                  Diagnostic Report &amp; Customer Quote
                </h2>
                {repairDetails?.diagnosticReport?.proposedRepairCost > 0 && canManageQuote && (
                  <button
                    type="button"
                    onClick={handlePreviewQuote}
                    disabled={previewLoading}
                    className="admin-btn-outline"
                    style={{ fontSize: "13px", padding: "6px 12px" }}
                  >
                    {previewLoading ? "Calculating..." : "Preview Markup Quote"}
                  </button>
                )}
              </div>

              {repairDetails?.diagnosticReport && (
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: "14px",
                    fontSize: "13px",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "10px",
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b", display: "block", fontSize: "12px" }}>Fault Found</span>
                    <strong style={{ color: "#0f172a" }}>{repairDetails.diagnosticReport.faultFound || "—"}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", display: "block", fontSize: "12px" }}>Repair Required</span>
                    <strong style={{ color: "#0f172a" }}>{repairDetails.diagnosticReport.repairRequired || "—"}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", display: "block", fontSize: "12px" }}>Engineer Proposed Cost</span>
                    <strong style={{ color: "#0f172a" }}>
                      ₦{Number(repairDetails.diagnosticReport.proposedRepairCost || 0).toLocaleString()}
                    </strong>
                  </div>
                </div>
              )}

              {repairDetails?.quote?.total > 0 && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: "12px",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    marginBottom: "14px",
                    fontSize: "13px",
                  }}
                >
                  {repairDetails.quote.engineerCost !== undefined && (
                    <div>
                      <span style={{ color: "#166534", display: "block", fontSize: "12px" }}>Engineer Cost</span>
                      <strong>₦{Number(repairDetails.quote.engineerCost).toLocaleString()}</strong>
                    </div>
                  )}
                  {repairDetails.quote.markupPercent !== undefined && (
                    <div>
                      <span style={{ color: "#166534", display: "block", fontSize: "12px" }}>Markup Applied</span>
                      <strong>{repairDetails.quote.markupPercent}%</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ color: "#166534", display: "block", fontSize: "12px" }}>Customer Quote Total</span>
                    <strong>₦{Number(repairDetails.quote.total).toLocaleString()}</strong>
                  </div>
                  {repairDetails.quote.priceOverridden && (
                    <div>
                      <span style={{ color: "#166534", display: "block", fontSize: "12px" }}>Override Reason</span>
                      <strong>{repairDetails.quote.overrideReason || "Manual override"}</strong>
                    </div>
                  )}
                </div>
              )}

              {quotePreview && (
                <div
                  style={{
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #fde68a",
                    background: "#fffbeb",
                    marginBottom: "14px",
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", marginBottom: "12px" }}>
                    <span>
                      Engineer Cost:{" "}
                      <strong>₦{Number(quotePreview.engineerCost ?? 0).toLocaleString()}</strong>
                    </span>
                    <span>
                      Markup:{" "}
                      <strong>{quotePreview.markupPercent ?? 10}%</strong>
                    </span>
                    <span>
                      Customer Price:{" "}
                      <strong>₦{Number(quotePreview.customerPrice ?? quotePreview.total ?? 0).toLocaleString()}</strong>
                    </span>
                  </div>

                  {canManageQuote && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "10px", alignItems: "end" }}>
                      <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#475569", marginBottom: "4px" }}>
                          Override Customer Price (optional)
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="Leave blank for markup price"
                          value={overridePrice}
                          onChange={(e) => setOverridePrice(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: "1px solid #d1d5db",
                            fontSize: "13px",
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "12px", color: "#475569", marginBottom: "4px" }}>
                          Override Reason (required if overriding)
                        </label>
                        <input
                          type="text"
                          placeholder="Reason for custom price..."
                          value={overrideReason}
                          onChange={(e) => setOverrideReason(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: "1px solid #d1d5db",
                            fontSize: "13px",
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSendAdminQuote}
                        disabled={sendingQuote}
                        className="admin-btn-yellow"
                        style={{ padding: "9px 14px", fontSize: "13px" }}
                      >
                        {sendingQuote ? "Sending..." : "Send Quote to Customer"}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Service Location Info Card */}
          <div className="adcard">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <h2
                style={{
                  fontSize: "17px",
                  fontWeight: "600",
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#0f172a",
                }}
              >
                <MapPin size={20} color="#10b981" /> Service Location Details
              </h2>

              {serviceLocation.label && (
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: "600",
                    background: "#f1f5f9",
                    color: "#475569",
                    padding: "4px 10px",
                    borderRadius: "6px",
                  }}
                >
                  {serviceLocation.label}
                </span>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              <div style={{ gridColumn: "span 2" }}>
                <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Formatted Address</p>
                <p style={{ margin: 0, fontWeight: "600", color: "#1e293b", fontSize: "15px" }}>
                  {serviceLocation.formattedAddress ||
                    serviceLocation.streetAddress ||
                    "No Address Recorded"}
                </p>
              </div>

              {serviceLocation.streetAddress && (
                <div style={{ gridColumn: "span 2" }}>
                  <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Street Address</p>
                  <p style={{ margin: 0, fontWeight: "500", color: "#334155" }}>
                    {serviceLocation.streetAddress}
                  </p>
                </div>
              )}

              <div>
                <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>City & State</p>
                <p style={{ margin: 0, fontWeight: "500", color: "#334155", textTransform: "capitalize" }}>
                  {[serviceLocation.city, serviceLocation.state].filter(Boolean).join(", ") || "N/A"}
                </p>
              </div>

              <div>
                <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>Country & Postal Code</p>
                <p style={{ margin: 0, fontWeight: "500", color: "#334155" }}>
                  {[serviceLocation.country, serviceLocation.postalCode].filter(Boolean).join(" - ") || "Nigeria"}
                </p>
              </div>

              {hasCoordinates && (
                <div style={{ gridColumn: "span 2", paddingTop: "8px" }}>
                  <p style={{ margin: "0 0 4px", fontSize: "12px", color: "#64748b" }}>GPS Coordinates</p>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <code
                      style={{
                        background: "#f8fafc",
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      {coordinates[1].toFixed(6)}, {coordinates[0].toFixed(6)}
                    </code>

                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "13px",
                          color: "#2563eb",
                          textDecoration: "none",
                          fontWeight: "500",
                        }}
                      >
                        <ExternalLink size={14} /> View on Google Maps
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="adcard">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
              }}
            >
              <h2
                style={{
                  fontSize: "17px",
                  fontWeight: "600",
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#0f172a",
                }}
              >
                <Wrench size={20} color="#f59e0b" /> Available Engineers
              </h2>

              <span
                style={{
                  background: engineers.length > 0 ? "#f0fdf4" : "#fef2f2",
                  color: engineers.length > 0 ? "#166534" : "#991b1b",
                  fontSize: "12px",
                  fontWeight: "600",
                  padding: "4px 10px",
                  borderRadius: "12px",
                  border: `1px solid ${engineers.length > 0 ? "#bbf7d0" : "#fecaca"}`,
                }}
              >
                {engineers.length} Found
              </span>
            </div>

            {canAssign ? (
              <>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
                  Select an engineer nearby to reassign this repair task based on their distance and current active workload.
                </p>

                {/* Interactive Engineer Card List */}
                {engineers.length > 0 ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
                    {engineers.map((item, index) => {
                      const eng = item.engineer || item;
                      const engId = eng.id || eng._id;
                      const engName =
                        eng.name ||
                        `${eng.fname || ""} ${eng.lname || ""}`.trim() ||
                        "Engineer";
                      const isSelected = selectedEngineerId === engId;
                      const distance = typeof item.distance === "number" ? item.distance : null;
                      const workload = item.workload || {};

                      return (
                        <div
                          key={engId || index}
                          onClick={() => setSelectedEngineerId(engId)}
                          style={{
                            border: `2px solid ${isSelected ? "#0f172a" : "#e2e8f0"}`,
                            borderRadius: "10px",
                            padding: "14px",
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                            background: isSelected ? "#f8fafc" : "#ffffff",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "6px" }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <input
                                  type="radio"
                                  name="selectedEngineer"
                                  checked={isSelected}
                                  onChange={() => setSelectedEngineerId(engId)}
                                  style={{ cursor: "pointer" }}
                                />
                                <span style={{ fontWeight: "600", fontSize: "15px", color: "#0f172a" }}>
                                  {engName}
                                </span>
                              </div>
                              <p style={{ margin: "2px 0 0 24px", fontSize: "12px", color: "#64748b" }}>
                                {eng.phoneNumber || eng.email}
                              </p>
                            </div>

                            {distance !== null && (
                              <span
                                style={{
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  background: distance === 0 ? "#dcfce7" : "#f1f5f9",
                                  color: distance === 0 ? "#15803d" : "#475569",
                                  padding: "3px 8px",
                                  borderRadius: "6px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Navigation size={11} />
                                {distance === 0 ? "0 km" : `${distance.toFixed(1)} km`}
                              </span>
                            )}
                          </div>

                          {/* Workload & Rating Details */}
                          <div
                            style={{
                              display: "flex",
                              gap: "16px",
                              marginTop: "10px",
                              paddingTop: "8px",
                              borderTop: "1px dashed #e2e8f0",
                              fontSize: "12px",
                              color: "#64748b",
                            }}
                          >
                            <div>
                              Active: <strong style={{ color: "#0f172a" }}>{workload.activeRepairs ?? 0}</strong>
                            </div>
                            <div>
                              Completed: <strong style={{ color: "#0f172a" }}>{workload.completedRepairs ?? 0}</strong>
                            </div>
                            {typeof workload.averageRating === "number" && workload.averageRating > 0 && (
                              <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                                <Star size={12} fill="#eab308" color="#eab308" />
                                <strong style={{ color: "#0f172a" }}>{workload.averageRating.toFixed(1)}</strong>
                              </div>
                            )}
                          </div>

                          {item.address?.formattedAddress && (
                            <p style={{ margin: "6px 0 0", fontSize: "11px", color: "#94a3b8" }}>
                              {item.address.formattedAddress}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "20px",
                      background: "#fef2f2",
                      border: "1px solid #fee2e2",
                      borderRadius: "8px",
                      color: "#991b1b",
                      fontSize: "13px",
                      marginBottom: "16px",
                    }}
                  >
                    No available engineers currently match the service partner criteria or location for this repair order.
                  </div>
                )}

                {/* Reassignment Reason (required by backend) */}
                <div style={{ marginBottom: "14px" }}>
                  <label
                    htmlFor="reassign-reason"
                    style={{
                      display: "block",
                      fontSize: "12.5px",
                      fontWeight: 700,
                      color: "#334155",
                      marginBottom: "6px",
                    }}
                  >
                    Reassignment Reason *
                  </label>
                  <input
                    id="reassign-reason"
                    type="text"
                    value={reassignReason}
                    onChange={(e) => setReassignReason(e.target.value)}
                    placeholder="e.g. Previous engineer declined / closer to customer"
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13.5px",
                    }}
                  />
                </div>

                {/* Reassign Action Button */}
                <button
                  type="button"
                  onClick={() => handleReassign()}
                  disabled={!selectedEngineerId || !reassignReason.trim() || reassigning}
                  className="admin-btn-primary"
                  style={{
                    width: "100%",
                    padding: "13px 20px",
                    opacity:
                      !selectedEngineerId || !reassignReason.trim() || reassigning
                        ? 0.55
                        : 1,
                    cursor:
                      !selectedEngineerId || !reassignReason.trim() || reassigning
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  {reassigning && <RefreshCw size={16} className="spin-animation" />}
                  {reassigning ? "Reassigning Repair..." : "Confirm Reassignment"}
                </button>
              </>
            ) : (
              <div
                style={{
                  padding: "16px",
                  background: "#f8fafc",
                  borderRadius: "8px",
                  border: "1px dashed #cbd5e1",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <ShieldAlert size={22} color="#64748b" />
                <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                  You have view-only access. Reassigning repairs requires the{" "}
                  <strong>repairs:assign</strong> permission.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
