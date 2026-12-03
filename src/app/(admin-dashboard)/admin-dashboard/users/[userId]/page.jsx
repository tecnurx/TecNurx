"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  User,
  ShieldCheck,
  Clock,
  AlertCircle,
  Smartphone,
  Shield,
} from "lucide-react";
import "./userid.css";
import { adminService } from "../../../../../../services/admin/admin";
import { deviceService } from "../../../../../../services/devices";
import TecNurxLoader from "@/components/TecNurxLoader";
import ImageLightbox from "@/components/ImageLightbox";
import { toast } from "@/components/CustomToast";

const UserDetailsPage = () => {
  const { userId } = useParams();
  const router = useRouter();

  const [userData, setUserData] = useState(null);
  const [deviceInsurances, setDeviceInsurances] = useState({});
  const [lightboxImages, setLightboxImages] = useState([]);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imgError, setImgError] = useState(false);
  const [approvingRemovalId, setApprovingRemovalId] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const response = await adminService.getUserbyId(userId);
        const payload = response.data || response;
        setUserData(payload);

        // Fetch per-device insurance details if devices are returned without embedded insurance
        const devList = payload?.devices || payload?.user?.devices || [];
        if (Array.isArray(devList) && devList.length > 0) {
          const insEntries = await Promise.allSettled(
            devList.map(async (d) => {
              const dId = d._id || d.id;
              if (!dId || d.insurance) return [dId, d.insurance || null];
              const insRes = await deviceService.getDeviceInsurance({ deviceId: dId });
              const ins = insRes?.data?.insurance || insRes?.insurance || insRes?.data || null;
              return [dId, ins];
            })
          );
          const map = {};
          insEntries.forEach((r) => {
            if (r.status === "fulfilled" && r.value?.[0]) {
              map[r.value[0]] = r.value[1];
            }
          });
          setDeviceInsurances(map);
        }
      } catch (err) {
        setError("Failed to load user details. Please try again.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [userId]);

  const handleApproveDeviceRemoval = async (dId) => {
    try {
      setApprovingRemovalId(dId);
      await adminService.approveDeviceRemoval(dId);
      toast.success("Device removal approved");
      setUserData((prev) =>
        prev
          ? {
              ...prev,
              devices: (prev.devices || []).map((d) =>
                (d._id || d.id) === dId
                  ? { ...d, isRemoved: true, status: "removed", removalRequest: "approved", removalStatus: "approved" }
                  : d
              ),
            }
          : prev
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not approve device removal."
      );
    } finally {
      setApprovingRemovalId(null);
    }
  };

  if (loading) {
    return <TecNurxLoader minHeight="65vh" size="lg" />;
  }

  if (error || !userData) {
    return (
      <div className="admin-dashboard">
        <div className="adcard" style={{ textAlign: "center", padding: "48px 24px" }}>
          <AlertCircle size={44} color="#ef4444" style={{ margin: "0 auto 12px" }} />
          <h2 style={{ margin: "0 0 12px", color: "#111827" }}>
            {error || "User not found"}
          </h2>
          <button
            type="button"
            onClick={() => router.back()}
            className="admin-btn-outline"
          >
            <ArrowLeft size={15} /> Go Back
          </button>
        </div>
      </div>
    );
  }

  const { user, stats } = userData;
  const devicesList = userData.devices || user?.devices || [];
  const isRealInsurance = (ins) => {
    if (!ins || typeof ins !== "object") return false;
    if (ins.isInsured === true) return true;
    if (ins.isInsured === false) {
      return Boolean(ins._id || ins.id || ins.policyNumber || ins.plan || ins.planName);
    }
    const st = String(ins.status || "").toLowerCase();
    return Boolean(
      ins._id ||
        ins.id ||
        ins.policyNumber ||
        ins.plan ||
        ins.planName ||
        (st && !["none", "uninsured", "inactive"].includes(st))
    );
  };

  const insurancePolicies = (() => {
    const direct =
      userData.insurances ||
      userData.policies ||
      user?.insurances ||
      (userData.insurance ? [userData.insurance] : []);
    if (Array.isArray(direct) && direct.length > 0) {
      return direct.filter(isRealInsurance);
    }
    // Also collect from devices + fetched deviceInsurances
    const fromDevices = [];
    devicesList.forEach((d) => {
      const dId = d._id || d.id;
      const ins = d.insurance || d.protectionPlan || deviceInsurances[dId];
      if (isRealInsurance(ins)) {
        fromDevices.push({ ...ins, _device: d });
      }
    });
    return fromDevices;
  })();

  const fullName = `${user.fname || ""} ${user.lname || ""}`.trim() || "User";
  const initials =
    `${user.fname?.[0] || ""}${user.lname?.[0] || ""}`.toUpperCase() || "US";

  return (
    <div className="admin-dashboard">
      {/* Topbar */}
      <div className="dashboard-header-row" style={{ alignItems: "center" }}>
        <button
          type="button"
          onClick={() => router.back()}
          className="admin-btn-outline"
        >
          <ArrowLeft size={16} /> Back to Users
        </button>

        <span className="admin-workspace-tag">
          <User size={14} />
          <span>User Profile</span>
        </span>
      </div>

      {/* Pitch-Black Hero Banner */}
      <div className="admin-hero-banner">
        <div className="admin-hero-left">
          <span className="admin-hero-pill">
            <span>●</span>
            <span>{user.isVerified ? "Verified Account" : "Unverified"}</span>
          </span>

          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {user.photo && user.photo !== "default.jpg" && !imgError ? (
              <Image
                src={user.photo}
                alt={fullName}
                width={52}
                height={52}
                onError={() => setImgError(true)}
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid rgba(255,255,255,0.25)",
                }}
              />
            ) : (
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  borderRadius: "50%",
                  background: "#ffb800",
                  color: "#000000",
                  fontWeight: 800,
                  fontSize: "18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {initials}
              </div>
            )}

            <div>
              <h1 className="admin-hero-title">{fullName}</h1>
              <p className="admin-hero-sub" style={{ textTransform: "capitalize" }}>
                {user.role || "Customer"} · {user.email}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="dashboard-cards">
        <div className="stat-card">
          <div>
            <span>Total Devices</span>
            <h3>{stats?.totalDevices ?? 0}</h3>
          </div>
          <User size={20} />
        </div>
        <div className="stat-card">
          <div>
            <span>Total Repairs</span>
            <h3>{stats?.totalRepairs ?? 0}</h3>
          </div>
          <Clock size={20} />
        </div>
        <div className="stat-card">
          <div>
            <span>Completed</span>
            <h3 style={{ color: "#15803d" }}>{stats?.completedRepairs ?? 0}</h3>
          </div>
          <ShieldCheck size={20} />
        </div>
        <div className="stat-card">
          <div>
            <span>Pending</span>
            <h3 style={{ color: "#b45309" }}>{stats?.pendingRepairs ?? 0}</h3>
          </div>
          <Clock size={20} />
        </div>
      </div>

      {/* Personal & Account Details Card */}
      <div className="adcard">
        <h2
          style={{
            fontSize: "18px",
            fontWeight: 700,
            color: "#111827",
            margin: "0 0 18px",
          }}
        >
          Account &amp; Personal Information
        </h2>

        {[
          { label: "Email Address", value: user.email || "Not provided" },
          { label: "Phone Number", value: user.phoneNumber || "Not provided" },
          {
            label: "Date of Birth",
            value: user.dateOfBirth
              ? new Date(user.dateOfBirth).toLocaleDateString("en-NG", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })
              : "Not provided",
          },
          {
            label: "Gender",
            value: user.gender || "Not specified",
            capitalize: true,
          },
          {
            label: "Verification Status",
            value: user.isVerified ? "Verified" : "Not Verified",
          },
          {
            label: "Joined",
            value: user.createdAt
              ? new Date(user.createdAt).toLocaleDateString()
              : "N/A",
          },
        ].map((row) => (
          <div
            key={row.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "16px",
              padding: "13px 0",
              borderBottom: "1px solid #f1f5f9",
              fontSize: "14px",
            }}
          >
            <span style={{ color: "#64748b" }}>{row.label}</span>
            <strong
              style={{
                color: "#111827",
                textTransform: row.capitalize ? "capitalize" : "none",
              }}
            >
              {row.value}
            </strong>
          </div>
        ))}
      </div>

      {/* Customer Devices Card */}
      <div className="adcard">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "18px",
          }}
        >
          <h2
            style={{
              fontSize: "18px",
              fontWeight: 700,
              color: "#111827",
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <Smartphone size={19} />
            <span>Customer Devices ({devicesList.length})</span>
          </h2>
        </div>

        {devicesList.length === 0 ? (
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            No devices registered for this customer.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {devicesList.map((dev, idx) => {
              const dId = dev._id || dev.id || idx;
              const devName = `${dev.brand || ""} ${dev.model || "Device"}`.trim();
              const vStatus = (dev.verificationStatus || dev.status || "registered").toLowerCase();
              const isVerified = vStatus === "verified";
              const ins = dev.insurance || dev.protectionPlan || deviceInsurances[dId];
              const photos = Array.isArray(dev.photos) ? dev.photos : [];

              return (
                <div
                  key={dId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "14px",
                    padding: "16px",
                    border: "1px solid #e5e7eb",
                    borderRadius: "14px",
                    background: "#ffffff",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                    {photos.length > 0 ? (
                      <img
                        src={photos[0]}
                        alt={devName}
                        onClick={() => {
                          setLightboxImages(photos);
                          setLightboxIndex(0);
                        }}
                        title="Click to enlarge"
                        style={{
                          width: "46px",
                          height: "46px",
                          borderRadius: "10px",
                          objectFit: "cover",
                          border: "1px solid #e2e8f0",
                          cursor: "zoom-in",
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "46px",
                          height: "46px",
                          borderRadius: "10px",
                          background: "#f8fafc",
                          border: "1px solid #e2e8f0",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#111827",
                          flexShrink: 0,
                        }}
                      >
                        <Smartphone size={20} />
                      </div>
                    )}

                    <div style={{ minWidth: 0 }}>
                      <h3 style={{ margin: "0 0 3px", fontSize: "15px", fontWeight: 700, color: "#111827" }}>
                        {devName}
                      </h3>
                      <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                        {dev.serialNumber ? `SN: ${dev.serialNumber} · ` : ""}
                        {dev.condition ? dev.condition.replace(/_/g, " ") : "Registered"}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    {isRealInsurance(ins) && (
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "9999px",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: "#fef3c7",
                          color: "#b45309",
                        }}
                      >
                        Insured
                      </span>
                    )}
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "9999px",
                        fontSize: "12px",
                        fontWeight: 600,
                        textTransform: "capitalize",
                        background: isVerified ? "#dcfce7" : "#f1f5f9",
                        color: isVerified ? "#15803d" : "#475569",
                      }}
                    >
                      {vStatus.replace(/_/g, " ")}
                    </span>
                    {(dev.removalRequest === "pending" ||
                      dev.removalRequested ||
                      dev.removalStatus === "pending") &&
                      !dev.isRemoved &&
                      dev.status !== "removed" && (
                        <button
                          type="button"
                          disabled={approvingRemovalId === dId}
                          onClick={() => handleApproveDeviceRemoval(dId)}
                          style={{
                            padding: "5px 12px",
                            borderRadius: "9999px",
                            fontSize: "12px",
                            fontWeight: 700,
                            border: "none",
                            background: "#dc2626",
                            color: "#ffffff",
                            cursor:
                              approvingRemovalId === dId
                                ? "not-allowed"
                                : "pointer",
                          }}
                        >
                          {approvingRemovalId === dId
                            ? "Approving..."
                            : "Approve Removal"}
                        </button>
                      )}
                    {(dev.isRemoved || dev.status === "removed") && (
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: "9999px",
                          fontSize: "12px",
                          fontWeight: 600,
                          background: "#fee2e2",
                          color: "#991b1b",
                        }}
                      >
                        Removed
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Customer Insurance View Card */}
      <div className="adcard">
        <h2
          style={{
            fontSize: "18px",
            fontWeight: 700,
            color: "#111827",
            margin: "0 0 18px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <Shield size={19} />
          <span>Customer Insurance ({insurancePolicies.length})</span>
        </h2>

        {insurancePolicies.length === 0 ? (
          <p style={{ margin: 0, color: "#64748b", fontSize: "14px" }}>
            No active or past insurance policies found for this customer.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {insurancePolicies.map((pol, idx) => {
              const pStatus = (pol.status || "active").toLowerCase();
              const isActive = pStatus === "active" || pStatus === "covered";
              const devName = pol._device
                ? `${pol._device.brand || ""} ${pol._device.model || ""}`.trim()
                : pol.deviceName || "Covered Device";

              return (
                <div
                  key={pol._id || pol.id || idx}
                  style={{
                    padding: "16px",
                    border: "1px solid #e5e7eb",
                    borderRadius: "14px",
                    background: "#ffffff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      marginBottom: "10px",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: "0 0 2px", fontSize: "15px", fontWeight: 700, color: "#111827" }}>
                        {pol.planName || pol.plan || "Device Protection Plan"}
                      </h3>
                      <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                        {devName}
                      </p>
                    </div>
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: "9999px",
                        fontSize: "12px",
                        fontWeight: 600,
                        textTransform: "capitalize",
                        background: isActive ? "#dcfce7" : "#f1f5f9",
                        color: isActive ? "#15803d" : "#475569",
                      }}
                    >
                      {pStatus.replace(/_/g, " ")}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "20px",
                      flexWrap: "wrap",
                      fontSize: "13px",
                      color: "#64748b",
                      paddingTop: "10px",
                      borderTop: "1px solid #f1f5f9",
                    }}
                  >
                    {pol.premium !== undefined && (
                      <span>
                        Premium:{" "}
                        <strong style={{ color: "#111827" }}>
                          ₦{Number(pol.premium).toLocaleString()}
                        </strong>
                      </span>
                    )}
                    {(pol.expiresAt || pol.expiryDate || pol.endDate) && (
                      <span>
                        Expires:{" "}
                        <strong style={{ color: "#111827" }}>
                          {new Date(
                            pol.expiresAt || pol.expiryDate || pol.endDate
                          ).toLocaleDateString()}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
};

export default UserDetailsPage;
