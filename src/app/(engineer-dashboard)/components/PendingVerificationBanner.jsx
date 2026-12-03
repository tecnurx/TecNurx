"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";

export function isUnverifiedEngineerError(err) {
  if (!err) return false;
  if (err?.response?.status === 403) return true;
  const msg = String(err?.response?.data?.message || err?.message || "").toLowerCase();
  return (
    msg.includes("403") ||
    msg.includes("not approved") ||
    msg.includes("not verified") ||
    msg.includes("pending approval") ||
    msg.includes("service partner")
  );
}

export default function PendingVerificationBanner({
  title = "Account Pending Admin Verification",
  message = "Your engineer profile has not been verified by an administrator yet. Once approved as a service partner, your assigned repairs, payouts, and job queue will unlock automatically.",
}) {
  return (
    <div
      className="eng-card"
      style={{
        marginBottom: "24px",
        background: "#fffbeb",
        borderColor: "#fde68a",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: "16px",
        flexWrap: "wrap",
        padding: "20px 24px",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: "14px", flex: 1, minWidth: "240px" }}>
        <div
          style={{
            width: "40px",
            height: "40px",
            borderRadius: "12px",
            background: "#fef3c7",
            color: "#b45309",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <ShieldAlert size={20} />
        </div>
        <div>
          <h3 style={{ margin: "0 0 4px", fontSize: "15.5px", fontWeight: 700, color: "#92400e" }}>
            {title}
          </h3>
          <p style={{ margin: 0, fontSize: "13.5px", color: "#78350f", lineHeight: 1.5 }}>
            {message}
          </p>
        </div>
      </div>

      <Link
        href="/engineer-dashboard/account-setup"
        className="eng-btn-outline"
        style={{ borderColor: "#f59e0b", color: "#92400e", background: "#ffffff" }}
      >
        <span>Check Account Setup</span>
        <ArrowRight size={14} />
      </Link>
    </div>
  );
}
