// app/register/page.tsx
"use client";

import logo from "@/assets/images/logo.png";
import useImg from "@/assets/images/use.svg";
import partImg from "@/assets/images/part.svg";

import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, Check, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/CustomToast";
import "./register.css";
import { authService } from "./../../../../services/auth";
import { validatePassword, getPasswordRequirements } from "@/lib/passwordValidation";

const INDUSTRIES = [
  "Technology & SaaS",
  "Finance & Banking",
  "Healthcare",
  "Education",
  "Retail & E-commerce",
  "Logistics & Supply Chain",
  "Manufacturing",
  "Media & Telecoms",
  "Professional Services",
  "Government & Public Sector",
  "Other",
];

const NIGERIA_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT - Abuja",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
];

const DEVICE_COUNT_OPTIONS = [
  { value: "1-10", label: "1–10 devices" },
  { value: "11-50", label: "11–50 devices" },
  { value: "51-100", label: "51–100 devices" },
  { value: "101-250", label: "101–250 devices" },
  { value: "251-500", label: "251–500 devices" },
  { value: "501+", label: "501+ devices" },
  { value: "unsure", label: "Unsure" },
];

const SERVICE_OPTIONS = [
  { value: "repairs_maintenance", label: "Repairs & Maintenance" },
  { value: "insurance_protection", label: "Insurance & Protection" },
  { value: "flexible_payments", label: "Flexible Payments" },
];

export default function MultiStepRegister() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [role, setRole] = useState("user");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  // Form data for Individual Signup & Business Demo
  const [formData, setFormData] = useState({
    // User fields
    fname: "",
    lname: "",
    email: "",
    phoneNumber: "",
    password: "",
    passwordConfirm: "",

    // Business Demo fields
    companyName: "",
    industry: "",
    state: "",
    deviceCount: "",
    website: "",
    servicesOfInterest: [],
    contactName: "",
    jobTitle: "",
    workEmail: "",
    phone: "",

    // Individual signup region
    country: "NG",

    // Shared
    photo: "default.jpg",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleServiceToggle = (serviceValue) => {
    setFormData((prev) => {
      const exists = prev.servicesOfInterest.includes(serviceValue);
      return {
        ...prev,
        servicesOfInterest: exists
          ? prev.servicesOfInterest.filter((s) => s !== serviceValue)
          : [...prev.servicesOfInterest, serviceValue],
      };
    });
  };

  const handleDemoSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (formData.servicesOfInterest.length === 0) {
      toast.error("Please select at least one service of interest.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        companyName: formData.companyName.trim(),
        industry: formData.industry,
        state: formData.state,
        deviceCount: formData.deviceCount,
        website: formData.website.trim() || undefined,
        servicesOfInterest: formData.servicesOfInterest,
        contactName: formData.contactName.trim(),
        jobTitle: formData.jobTitle.trim(),
        workEmail: formData.workEmail.trim(),
        phone: formData.phone.trim(),
      };

      await authService.scheduleDemo(payload);
      toast.success("Demo request submitted!");
      setDemoSubmitted(true);
    } catch (err) {
      console.error("Demo request error:", err);
      toast.error(
        err.response?.data?.message ||
          "Could not submit demo request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step < 2) setStep(step + 1);
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    setLoading(true);

    // Validate passwords match
    if (formData.password !== formData.passwordConfirm) {
      toast.error("Passwords do not match!");
      setLoading(false);
      return;
    }

    // Validate password strength with regex
    const passwordCheck = validatePassword(formData.password);
    if (!passwordCheck.isValid) {
      toast.error(passwordCheck.message);
      setLoading(false);
      return;
    }

    try {
      let payload = {
        photo: formData.photo,
      };

      if (role === "user") {
        if (formData.country === "GH") {
          toast.error("TecNurx is not yet available in your region (Ghana).");
          setLoading(false);
          return;
        }
        payload = {
          ...payload,
          fname: formData.fname.trim(),
          lname: formData.lname.trim(),
          email: formData.email.trim(),
          phoneNumber: formData.phoneNumber,
          password: formData.password,
          passwordConfirm: formData.passwordConfirm,
          country: formData.country || "NG",
          region: formData.country || "NG",
          role: "user",
        };

        // This is the real signup
        await authService.signup(payload);

        // Only show success and proceed if NO error
        toast.success(
          "Account created! Please check your email for verification code.",
        );

        // Save email for verification page
        localStorage.setItem("pendingVerificationEmail", formData.email.trim());
        setLoading(false);

        // Redirect after a short delay so user sees the toast
        setTimeout(() => {
          router.push("/verify-email");
        }, 1000);
      } else {
        // Partner flow (same logic)
        payload = {
          ...payload,
          coName: formData.coName,
          email: formData.partnerEmail || formData.email,
          phoneNumber: formData.partnerPhone,
          role: "partner",
          // add more fields later
        };

        await authService.signup(payload);
        toast.success("Partner application submitted! We'll review it soon.");
        // No email verification for partners? Skip redirect or change route
      }
    } catch (err) {
      // This block runs ONLY on actual error
      console.error("Signup error:", err);

      if (err.response?.data?.code === 11000) {
        const field = Object.keys(err.response.data.keyPattern)[0];
        const value = err.response.data.keyValue[field];
        toast.error(
          field === "email"
            ? `Email "${value}" is already registered!`
            : `Phone "${value}" is already in use!`,
        );
      } else if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      } else {
        toast.error("Signup failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-wrap">
      {/* STEP 1 – Welcome / Account Type Selection */}
      {step === 1 && (
        <div className="steps">
          <Link href="/">
            <Image src={logo} alt="logo" width={120} />
          </Link>

          <div className="regcard">
            <div className="welcome">
              <h1>Welcome!</h1>
              <h2>First things first...</h2>
              <p>What best describes what you want to do?</p>
            </div>

            <div className="user-partner">
              <button
                type="button"
                onClick={() => {
                  setRole("user");
                  setStep(2);
                }}
                className={role === "user" ? "activeselect" : ""}
              >
                <Image src={useImg} alt="user" />
                <h3>Individual</h3>
                <p>Create Account</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole("partner");
                  setStep(2);
                }}
                className={role === "partner" ? "activeselect" : ""}
              >
                <Image src={partImg} alt="partner" />
                <h3>Business</h3>
                <p>Schedule a Demo</p>
              </button>
            </div>

            <div className="alr-login">
              Already have an account? <Link href="/login">Sign In</Link>
            </div>
          </div>
        </div>
      )}
      {/* USER FLOW — Single Consolidated Signup Form */}
      {role === "user" && step === 2 && (
        <div className="steps">
          <Link href="/">
            <Image src={logo} alt="logo" width={120} />
          </Link>
          <div className="regcard">
            <div className="welcome">
              <h1>
                Create your <span>account</span>
              </h1>
              <p>Enter your details to get started</p>
            </div>

            <form onSubmit={handleSubmit} className="form space-y-4">
              <div className="two-form-group">
                <div className="form-group">
                  <label>First Name</label>
                  <input
                    type="text"
                    name="fname"
                    value={formData.fname}
                    onChange={handleChange}
                    placeholder="John"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name</label>
                  <input
                    type="text"
                    name="lname"
                    value={formData.lname}
                    onChange={handleChange}
                    placeholder="Doe"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="john@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  placeholder="1234567890"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="reg-country">Country / Region</label>
                <select
                  id="reg-country"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                >
                  <option value="NG">Nigeria (NG)</option>
                  <option value="GH">Ghana (GH · Coming Soon)</option>
                </select>
                {formData.country === "GH" && (
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "12.5px",
                      color: "#b45309",
                      fontWeight: 600,
                    }}
                  >
                    TecNurx is not yet available in your region. Registrations are
                    currently open for Nigeria only.
                  </p>
                )}
              </div>

              <div className="form-group relative">
                <label>Create Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                />
                <span
                  className="eye"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <Eye size={20} /> : <EyeOff size={20} />}
                </span>
                {formData.password && (
                  <div
                    style={{
                      background: "#f9fafb",
                      border: "1px solid #e5e7eb",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      marginTop: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <p style={{ fontWeight: 600, color: "#374151", marginBottom: "6px" }}>
                      Password must contain:
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "4px" }}>
                      {getPasswordRequirements(formData.password).map((req, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            color: req.met ? "#16a34a" : "#6b7280",
                            transition: "color 0.2s ease",
                          }}
                        >
                          {req.met ? (
                            <Check size={14} color="#16a34a" strokeWidth={3} />
                          ) : (
                            <span
                              style={{
                                width: "6px",
                                height: "6px",
                                borderRadius: "50%",
                                backgroundColor: "#9ca3af",
                                display: "inline-block",
                                marginLeft: "4px",
                                marginRight: "4px",
                              }}
                            />
                          )}
                          <span>{req.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="form-group relative">
                <label>Confirm Password</label>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="passwordConfirm"
                  value={formData.passwordConfirm}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                />
                <span
                  className="eye"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <Eye size={20} />
                  ) : (
                    <EyeOff size={20} />
                  )}
                </span>
                {formData.password &&
                  formData.passwordConfirm &&
                  formData.password !== formData.passwordConfirm && (
                    <small style={{ color: "#dc2626", fontSize: "12px", marginTop: "4px", display: "block" }}>
                      Passwords do not match
                    </small>
                  )}
              </div>

              <p className="crt-p text-center text-sm">
                By creating an account you agree to our <br />
                <Link href="/terms-conditions" target="_blank">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy-policy" target="_blank">
                  Privacy Policy
                </Link>
              </p>

              <div className="btns">
                <button type="button" onClick={prevStep}>
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`submit-btn ${loading ? "submit-disable" : ""}`}
                >
                  {loading ? "Creating Account..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* BUSINESS FLOW — Schedule a Demo */}
      {role === "partner" && step === 2 && (
        <div className="steps">
          <Link href="/">
            <Image src={logo} alt="logo" width={120} />
          </Link>

          <div className="regcard">
            {demoSubmitted ? (
              <div className="demo-confirmation">
                <div className="demo-confirmation-icon">
                  <CheckCircle2 size={36} color="#16a34a" />
                </div>
                <h1>
                  Demo request <span>received</span>
                </h1>
                <p>
                  Thank you, <strong>{formData.contactName}</strong>. We have
                  received your request for{" "}
                  <strong>{formData.companyName}</strong>. Our team will reach
                  out to <strong>{formData.workEmail}</strong> to arrange a
                  demo.
                </p>
                <div className="btns">
                  <Link href="/" className="demo-home-btn">
                    Back to Home
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="welcome">
                  <h1>
                    Schedule a <span>Demo</span>
                  </h1>
                  <p>
                    Tell us about your business and our team will reach out to
                    arrange a walkthrough
                  </p>
                </div>

                <form onSubmit={handleDemoSubmit} className="form">
                  <div className="form-group">
                    <label htmlFor="demo-company">Company Name</label>
                    <input
                      id="demo-company"
                      type="text"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      placeholder="Acme Corp"
                      required
                    />
                  </div>

                  <div className="two-form-group">
                    <div className="form-group">
                      <label htmlFor="demo-industry">Industry</label>
                      <select
                        id="demo-industry"
                        name="industry"
                        value={formData.industry}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Select industry</option>
                        {INDUSTRIES.map((ind) => (
                          <option key={ind} value={ind}>
                            {ind}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="demo-state">State</label>
                      <select
                        id="demo-state"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Select state</option>
                        {NIGERIA_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="two-form-group">
                    <div className="form-group">
                      <label htmlFor="demo-devices">Device Count</label>
                      <select
                        id="demo-devices"
                        name="deviceCount"
                        value={formData.deviceCount}
                        onChange={handleChange}
                        required
                      >
                        <option value="">Select device count</option>
                        {DEVICE_COUNT_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label htmlFor="demo-website">Website (Optional)</label>
                      <input
                        id="demo-website"
                        type="url"
                        name="website"
                        value={formData.website}
                        onChange={handleChange}
                        placeholder="https://company.com"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Services of Interest</label>
                    <div className="demo-services-list">
                      {SERVICE_OPTIONS.map((service) => {
                        const checked = formData.servicesOfInterest.includes(
                          service.value
                        );
                        return (
                          <label
                            key={service.value}
                            className={`demo-service-option ${
                              checked ? "selected" : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                handleServiceToggle(service.value)
                              }
                            />
                            <span>{service.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="two-form-group">
                    <div className="form-group">
                      <label htmlFor="demo-contact">Contact Name</label>
                      <input
                        id="demo-contact"
                        type="text"
                        name="contactName"
                        value={formData.contactName}
                        onChange={handleChange}
                        placeholder="Jane Doe"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="demo-title">Job Title</label>
                      <input
                        id="demo-title"
                        type="text"
                        name="jobTitle"
                        value={formData.jobTitle}
                        onChange={handleChange}
                        placeholder="IT Operations Manager"
                        required
                      />
                    </div>
                  </div>

                  <div className="two-form-group">
                    <div className="form-group">
                      <label htmlFor="demo-email">Work Email</label>
                      <input
                        id="demo-email"
                        type="email"
                        name="workEmail"
                        value={formData.workEmail}
                        onChange={handleChange}
                        placeholder="jane@company.com"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor="demo-phone">Phone Number</label>
                      <input
                        id="demo-phone"
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="08012345678"
                        required
                      />
                    </div>
                  </div>

                  <div className="btns">
                    <button type="button" onClick={prevStep}>
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className={`submit-btn ${loading ? "submit-disable" : ""}`}
                    >
                      {loading ? "Submitting..." : "Schedule a Demo"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
