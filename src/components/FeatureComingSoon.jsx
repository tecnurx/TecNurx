"use client";

import React, { useState } from "react";
import Image from "next/image";
import comingSoonHero from "@/assets/images/coming-soon-hero.png";
import rocketIcon from "@/assets/images/coming-soon-rocket.png";
import shieldIcon from "@/assets/images/coming-soon-shield.png";
import cartIcon from "@/assets/images/coming-soon-cart.png";
import cloverIcon from "@/assets/images/coming-soon-clover.png";
import pawnIcon from "@/assets/images/coming-soon-pawn.png";
import Footer from "@/components/footer/Footer";
import { CheckCircle2, X } from "lucide-react";
import { toast } from "@/components/CustomToast";
import { waitlistService } from "../../services/waitlist";
import "./feature-coming-soon.css";

export default function FeatureComingSoon() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState("gadget_insurance");
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [successModalData, setSuccessModalData] = useState(null);

  const handleNotifySubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (!service) {
      toast.error("Please select a service.");
      return;
    }
    if (!consent) {
      toast.error("Please agree to receive launch updates.");
      return;
    }
    try {
      setSubmitting(true);
      await waitlistService.subscribe({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        email: trimmed,
        service,
        consent,
      });
      setSubmitted(true);
      setSuccessModalData({
        email: trimmed,
        serviceLabel:
          service === "gadget_sales" ? "Gadget Sales" : "Gadget Insurance",
      });
      setEmail("");
      setFirstName("");
      setLastName("");
      setPhone("");
      toast.success("You're on the list! We'll notify you when we launch.");
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Could not join waitlist. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fcs-page">
      <div className="fcs-main">
        {/* Badge & Heading */}
        <section className="fcs-hero-header">
          <div className="fcs-badge-row">
            <span className="fcs-badge-line" aria-hidden="true" />
            <div className="fcs-badge">
              <Image
                src={rocketIcon}
                alt=""
                width={22}
                height={22}
                className="fcs-badge-icon"
              />
              <span>Coming Soon</span>
            </div>
            <span className="fcs-badge-line" aria-hidden="true" />
          </div>

          <h1 className="fcs-title">
            <span className="fcs-title-dark">Something Exciting</span>
            <span className="fcs-title-yellow">is on the way!</span>
          </h1>
        </section>

        {/* Hero Artwork + Subtitle */}
        <section className="fcs-hero-visual">
          <p className="fcs-subtitle">
            Our Gadget Insurance and Gadget Sales features are currently in
            development and will be launched soon.
          </p>
          <div className="fcs-hero-art-wrap">
            <Image
              src={comingSoonHero}
              alt="TecNurx Gadget Insurance and Gadget Sales coming soon"
              priority
              className="fcs-hero-art"
            />
          </div>
        </section>

        {/* Benefits Strip */}
        <section
          className="fcs-benefits"
          aria-label="Upcoming feature highlights"
        >
          <article className="fcs-benefit-card">
            <div className="fcs-benefit-icon" aria-hidden="true">
              <Image src={shieldIcon} alt="" width={38} height={38} />
            </div>
            <h2>Protect Your Devices</h2>
            <p>Get covered for accidental damage, theft and more.</p>
          </article>

          <article className="fcs-benefit-card fcs-benefit-divider">
            <div className="fcs-benefit-icon" aria-hidden="true">
              <Image src={cartIcon} alt="" width={38} height={38} />
            </div>
            <h2>Shop with Confidence</h2>
            <p>Discover top-rated devices at amazing prices.</p>
          </article>

          <article className="fcs-benefit-card fcs-benefit-divider">
            <div className="fcs-benefit-icon" aria-hidden="true">
              <Image src={cloverIcon} alt="" width={38} height={38} />
            </div>
            <h2>Be the First to Know</h2>
            <p>Get notified when we&apos;re live.</p>
          </article>
        </section>

        {/* Stay Updated Dark CTA */}
        <section className="fcs-cta-card">
          <div className="fcs-cta-ring fcs-cta-ring-bl" aria-hidden="true" />
          <div className="fcs-cta-ring fcs-cta-ring-tr" aria-hidden="true" />

          <div className="fcs-cta-left">
            <div className="fcs-cta-pawn" aria-hidden="true">
              <Image src={pawnIcon} alt="" width={37} height={37} />
            </div>
            <h2>
              Stay Updated
              <br />
              <span>on </span>
              <span className="fcs-cta-highlight">Our Launch</span>
            </h2>
            <p>
              Enter your email address and be the first to know when Gadget
              Insurance and Gadget Sales go live.
            </p>
          </div>

          <div className="fcs-cta-right">
            <form onSubmit={handleNotifySubmit} className="fcs-notify-form">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "10px",
                  marginBottom: "10px",
                }}
              >
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  aria-label="First name"
                  style={{
                    padding: "11px 14px",
                    borderRadius: "9999px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    background: "#ffffff",
                  }}
                />
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  aria-label="Last name"
                  style={{
                    padding: "11px 14px",
                    borderRadius: "9999px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    background: "#ffffff",
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "10px",
                  marginBottom: "10px",
                }}
              >
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  aria-label="Phone number"
                  style={{
                    padding: "11px 14px",
                    borderRadius: "9999px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    background: "#ffffff",
                  }}
                />
                <select
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  aria-label="Service of interest"
                  required
                  style={{
                    padding: "11px 14px",
                    borderRadius: "9999px",
                    border: "1px solid #e2e8f0",
                    fontSize: "14px",
                    background: "#ffffff",
                    fontWeight: 600,
                  }}
                >
                  <option value="gadget_insurance">Gadget Insurance</option>
                  <option value="gadget_sales">Gadget Sales</option>
                </select>
              </div>

              <div className="fcs-input-pill">
                <span className="fcs-mail-icon" aria-hidden="true">
                  ✉
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  aria-label="Email address for launch notification"
                  required
                />
                <button
                  type="submit"
                  className="fcs-notify-btn"
                  disabled={submitting}
                  style={
                    submitting
                      ? { opacity: 0.65, cursor: "not-allowed" }
                      : undefined
                  }
                >
                  <span>
                    {submitting
                      ? "Saving..."
                      : submitted
                      ? "Notified"
                      : "Notify Me"}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "12.5px",
                  color: "#e2e8f0",
                  marginTop: "10px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>I agree to receive launch updates for this service.</span>
              </label>

              <div className="fcs-safe-note">
                <span className="fcs-safe-diamond" aria-hidden="true">
                  ♢
                </span>
                <span>Your information is safe with us.</span>
              </div>
            </form>
          </div>
        </section>
      </div>

      <Footer newsPaperWrap={true} />

      {successModalData && (
        <div
          onClick={() => setSuccessModalData(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(8, 8, 8, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#ffffff",
              borderRadius: "24px",
              padding: "32px 28px",
              maxWidth: "420px",
              width: "100%",
              textAlign: "center",
              position: "relative",
              boxShadow: "0 20px 40px rgba(0,0,0,0.16)",
            }}
          >
            <button
              type="button"
              onClick={() => setSuccessModalData(null)}
              aria-label="Close"
              style={{
                position: "absolute",
                top: "16px",
                right: "16px",
                background: "#f1f5f9",
                border: "none",
                borderRadius: "9999px",
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "#475569",
              }}
            >
              <X size={16} />
            </button>

            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "9999px",
                background: "#dcfce7",
                color: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <CheckCircle2 size={32} />
            </div>

            <h3 style={{ margin: "0 0 8px", fontSize: "22px", fontWeight: 800, color: "#080808" }}>
              You&apos;re on the waitlist!
            </h3>
            <p style={{ margin: "0 0 22px", fontSize: "14.5px", color: "#64748b", lineHeight: 1.55 }}>
              We&apos;ve registered <strong>{successModalData.email}</strong> for{" "}
              <strong>{successModalData.serviceLabel}</strong>. We&apos;ll notify you as
              soon as it goes live.
            </p>
            <button
              type="button"
              onClick={() => setSuccessModalData(null)}
              style={{
                width: "100%",
                padding: "12px 20px",
                borderRadius: "9999px",
                border: "none",
                background: "#ffc200",
                color: "#080808",
                fontWeight: 700,
                fontSize: "15px",
                cursor: "pointer",
              }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
