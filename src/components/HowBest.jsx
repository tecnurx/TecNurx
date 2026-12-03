"use client";

import { ArrowRight, Mail, MessageSquare, Phone, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import how1 from "../assets/images/how1.svg";
import how2 from "../assets/images/how2.svg";
import how3 from "../assets/images/how3.svg";
import how5 from "../assets/images/how5.svg";

const HowBest = () => {
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    if (!contactOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setContactOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [contactOpen]);

  const howbestList = [
    {
      id: 1,
      img: how1,
      title: "Start a claim",
      desc: "Submit a new claim for your device quickly and easily. We'll guide you through the process to get your issue resolved",
      href: "/insurance",
    },
    {
      id: 2,
      img: how2,
      title: "Fix something",
      desc: "Don't let a broken device slow you down. Schedule an expert repair with our technicians to get your gadget working like new",
      href: "/dashboard/repairs/book",
    },
    {
      id: 3,
      img: how3,
      title: "Protect device",
      desc: "Give yourself peace of mind with our protection plans. Our flexible options cover everything from accidental damage to unexpected failures",
      href: "/insurance",
    },
    {
      id: 5,
      img: how5,
      title: "Contact us",
      desc: "Reach out to our customer support team for any questions you have about our services or your account",
      href: "#",
      isContactModal: true,
    },
  ];

  return (
    <div className="how-best-section">
      <div className="how-best-wrap">
        <div className="how-head">
          <h1>
            How best <span>can we help you?</span>
          </h1>
          <p>Select a service below to start</p>
        </div>
        <div className="best-grid">
          {howbestList.map((how) => (
            <div key={how.id} className="best-box">
              <Image src={how.img} alt={how.title} />
              <div className="grid-txt">
                <h2>{how.title}</h2>
                <p>{how.desc}</p>
                {how.isContactModal ? (
                  <button
                    type="button"
                    className="how-contact-trigger"
                    onClick={() => setContactOpen(true)}
                  >
                    <span>Proceed</span> <ArrowRight size={20} />
                  </button>
                ) : (
                  <Link href={how.href}>
                    <span>Proceed</span> <ArrowRight size={20} />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {contactOpen && (
        <div
          className="contact-modal-overlay"
          onClick={() => setContactOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
        >
          <div
            className="contact-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="contact-modal-header">
              <div>
                <h3 id="contact-modal-title">Contact TecNurx</h3>
                <p>Choose your preferred channel to reach our support team</p>
              </div>
              <button
                type="button"
                className="contact-modal-close"
                onClick={() => setContactOpen(false)}
                aria-label="Close contact modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="contact-modal-channels">
              <a
                href="tel:+2349168701802"
                className="contact-modal-item"
              >
                <div className="contact-modal-icon">
                  <Phone size={20} />
                </div>
                <div className="contact-modal-info">
                  <span className="contact-modal-label">Phone</span>
                  <span className="contact-modal-value">+234 916 870 1802</span>
                </div>
                <ArrowRight size={16} className="contact-modal-arrow" />
              </a>

              <a
                href="mailto:contact@tecnurx.com"
                className="contact-modal-item"
              >
                <div className="contact-modal-icon">
                  <Mail size={20} />
                </div>
                <div className="contact-modal-info">
                  <span className="contact-modal-label">Email</span>
                  <span className="contact-modal-value">contact@tecnurx.com</span>
                </div>
                <ArrowRight size={16} className="contact-modal-arrow" />
              </a>

              <a
                href="https://wa.me/2349168701802"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-modal-item"
              >
                <div className="contact-modal-icon">
                  <MessageSquare size={20} />
                </div>
                <div className="contact-modal-info">
                  <span className="contact-modal-label">WhatsApp</span>
                  <span className="contact-modal-value">+234 916 870 1802</span>
                </div>
                <ArrowRight size={16} className="contact-modal-arrow" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HowBest;
