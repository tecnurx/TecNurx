"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import rate from "@/assets/images/rate.svg";
import heroGrid from "@/assets/images/hero-grid.png";
import float1 from "@/assets/images/hero-float-1.png";
import float2 from "@/assets/images/hero-float-2.png";
import float3 from "@/assets/images/hero-float-3.png";
import float4 from "@/assets/images/hero-float-4.png";
import float5 from "@/assets/images/hero-float-5.png";
import float6 from "@/assets/images/hero-float-6.png";
import "@/app/home.css";
import Link from "next/link";

const numberStat = [
  { id: 1, end: 2000, suffix: "+", title: "Successful Repairs" },
  { id: 2, end: 24, suffix: " Hrs", title: "Repair Time" },
  { id: 3, end: 10, suffix: "x", title: "Response Rate" },
  { id: 4, end: 20, suffix: "+", title: "Tech Partner Companies" },
];

function AnimatedNumber({ end, suffix = "", duration = 1800 }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime = null;
    let animationFrameId;

    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - (1 - progress) ** 4;
      const current = Math.floor(end * eased);
      setCount(current);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        setCount(end);
      }
    };

    const timeout = setTimeout(() => {
      animationFrameId = requestAnimationFrame(animate);
    }, 300);

    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(animationFrameId);
    };
  }, [end, duration]);

  return (
    <>
      {count.toLocaleString()}
      {suffix}
    </>
  );
}

const HeroSection = () => {
  const handleGetStartedClick = (e) => {
    const el = document.getElementById("GetQuote");
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth" });
      if (window.location.hash !== "#GetQuote") {
        window.history.pushState(null, "", "#GetQuote");
      }
    }
  };

  return (
    <>
      <main className="hero-centered-section">
        <div
          className="hero-centered-grid"
          style={{ backgroundImage: `url(${heroGrid.src})` }}
          aria-hidden="true"
        />

        <div className="hero-centered-inner">
          {/* Floating background icons */}
          <div className="hero-float-icon hero-float-tl" aria-hidden="true">
            <Image src={float1} alt="" width={64} height={64} />
          </div>
          <div className="hero-float-icon hero-float-ml" aria-hidden="true">
            <Image src={float4} alt="" width={64} height={64} />
          </div>
          <div className="hero-float-icon hero-float-bl" aria-hidden="true">
            <Image src={float3} alt="" width={64} height={64} />
          </div>
          <div className="hero-float-icon hero-float-tr" aria-hidden="true">
            <Image src={float6} alt="" width={64} height={64} />
          </div>
          <div className="hero-float-icon hero-float-mr" aria-hidden="true">
            <Image src={float5} alt="" width={64} height={64} />
          </div>
          <div className="hero-float-icon hero-float-br" aria-hidden="true">
            <Image src={float2} alt="" width={64} height={64} />
          </div>

          <div className="hero-centered-content">
            {/* <Image
              src={rate}
              alt="Rated 5 stars"
              priority
              className="hero-centered-badge"
            /> */}

            <h1>
              All your device needs, solved with{" "}
              <span className="hero-centered-highlight">
                flexible payment plans
              </span>
            </h1>

            <p>
              Get professional repairs, protection plans, and new devices with
              affordable pickup and delivery
            </p>

            <Link
              href="/#GetQuote"
              onClick={handleGetStartedClick}
              className="hero-centered-cta"
            >
              Get started
            </Link>
          </div>
        </div>
      </main>

      {/* Numbers
      <section className="number-section">
        <div className="num-top">
          <span>Talking numbers...</span>
        </div>
        <div className="num-div"></div>
        <div className="numbers-wrap">
          {numberStat.map((stat) => (
            <div key={stat.id} className="stat-item">
              <h2 className="stat-value">
                <AnimatedNumber
                  end={stat.end}
                  suffix={stat.suffix}
                  duration={1800}
                />
              </h2>
              <h3>{stat.title}</h3>
            </div>
          ))}
        </div>
      </section>
      */}
    </>
  );
};

export default HeroSection;
