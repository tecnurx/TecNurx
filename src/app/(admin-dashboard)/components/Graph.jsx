// components/Graph.jsx
"use client";

import React, { useMemo, useState } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import "./graph.css";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const AdminGraph = ({ repairs = [], payments = [] }) => {
  const [metric, setMetric] = useState("revenue"); // "revenue" | "repairs"

  const chartFontFamily = useMemo(() => {
    if (typeof window !== "undefined") {
      const bodyFont = window.getComputedStyle(document.body).fontFamily;
      if (bodyFont) return bodyFont;
    }
    return '"Plus Jakarta Sans", sans-serif';
  }, []);

  const targetYear = useMemo(() => {
    const dates = [
      ...repairs.map((r) => r.bookingCharge?.paidAt || r.createdAt),
      ...payments.map((p) => p.dateInitiated || p.createdAt),
    ]
      .filter(Boolean)
      .map((d) => new Date(d).getFullYear())
      .filter((y) => !Number.isNaN(y));
    return dates.length > 0 ? Math.max(...dates) : new Date().getFullYear();
  }, [repairs, payments]);

  const { monthlyRevenue, monthlyRepairs } = useMemo(() => {
    const rev = new Array(12).fill(0);
    const counts = new Array(12).fill(0);

    if (Array.isArray(repairs) && repairs.length > 0) {
      repairs.forEach((r) => {
        const created = r.createdAt ? new Date(r.createdAt) : null;
        if (created && !Number.isNaN(created.getTime()) && created.getFullYear() === targetYear) {
          counts[created.getMonth()] += 1;
        }

        const paidAmount =
          Number(r.amountPaid) > 0
            ? Number(r.amountPaid)
            : r.bookingCharge?.status === "completed"
            ? Number(r.bookingCharge?.total || 0)
            : 0;

        if (paidAmount > 0) {
          const paidDateRaw = r.bookingCharge?.paidAt || r.updatedAt || r.createdAt;
          const paidDate = paidDateRaw ? new Date(paidDateRaw) : null;
          if (paidDate && !Number.isNaN(paidDate.getTime()) && paidDate.getFullYear() === targetYear) {
            rev[paidDate.getMonth()] += paidAmount;
          }
        }
      });
    } else if (Array.isArray(payments) && payments.length > 0) {
      payments.forEach((p) => {
        const raw = p.dateInitiated || p.createdAt;
        const dt = raw ? new Date(raw) : null;
        if (dt && !Number.isNaN(dt.getTime()) && dt.getFullYear() === targetYear) {
          rev[dt.getMonth()] += Number(p.amount || 0);
        }
      });
    }

    return { monthlyRevenue: rev, monthlyRepairs: counts };
  }, [repairs, payments, targetYear]);

  const isRevenue = metric === "revenue";

  const data = {
    labels: MONTH_NAMES.map((m) => `${m} ${targetYear}`),
    datasets: [
      {
        label: isRevenue ? "Transaction Flow" : "Repair Bookings",
        data: isRevenue ? monthlyRevenue : monthlyRepairs,
        backgroundColor: "#ffc400",
        borderColor: "#f59e0b",
        borderWidth: 1,
        borderRadius: 8,
        hoverBackgroundColor: "#d39e16",
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: true,
        text: isRevenue
          ? `Monthly Transaction Flow (${targetYear})`
          : `Monthly Repair Bookings (${targetYear})`,
        font: {
          family: chartFontFamily,
          size: 18,
          weight: "bold",
        },
        color: "#1f2937",
        padding: {
          top: 10,
          bottom: 20,
        },
      },
      tooltip: {
        backgroundColor: "#1f2937",
        titleFont: { family: chartFontFamily, size: 14 },
        bodyFont: { family: chartFontFamily, size: 14 },
        callbacks: {
          label: (context) =>
            isRevenue
              ? `₦${Number(context.parsed.y || 0).toLocaleString()}`
              : `${context.parsed.y} repairs`,
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "#6b7280",
          font: {
            family: chartFontFamily,
            size: 12,
          },
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: "#e5e7eb",
        },
        ticks: {
          color: "#6b7280",
          precision: isRevenue ? undefined : 0,
          callback: (value) =>
            isRevenue ? `₦${Number(value).toLocaleString()}` : value,
          font: {
            family: chartFontFamily,
            size: 12,
          },
        },
      },
    },
  };

  return (
    <div className="graph-container">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
          marginBottom: "12px",
        }}
      >
        <h2 className="graph-header" style={{ margin: 0 }}>
          {isRevenue ? "Transaction Flow" : "Repair Bookings"}
        </h2>

        <div
          style={{
            display: "inline-flex",
            background: "#f1f5f9",
            padding: "4px",
            borderRadius: "10px",
            gap: "4px",
          }}
        >
          <button
            type="button"
            onClick={() => setMetric("revenue")}
            style={{
              border: "none",
              borderRadius: "8px",
              padding: "6px 12px",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              background: isRevenue ? "#080808" : "transparent",
              color: isRevenue ? "#ffffff" : "#475569",
            }}
          >
            Revenue (₦)
          </button>
          <button
            type="button"
            onClick={() => setMetric("repairs")}
            style={{
              border: "none",
              borderRadius: "8px",
              padding: "6px 12px",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              background: !isRevenue ? "#080808" : "transparent",
              color: !isRevenue ? "#ffffff" : "#475569",
            }}
          >
            Repairs Count
          </button>
        </div>
      </div>

      <div className="chart-container">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
};

export default AdminGraph;
