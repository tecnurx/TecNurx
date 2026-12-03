"use client";

import React, { useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import sidebarLogo from "@/assets/images/sidebar-logo.png";
import {
  ArrowLeftRight,
  Bike,
  Cog,
  File,
  LayoutGridIcon,
  LogOut,
  UserCircle,
  UserCog,
  Users,
  ShieldCheck,
  KeyRound,
  LifeBuoy,
  Banknote,
  Building2,
  ChevronDown,
  ClipboardList,
  FileSpreadsheet,
  Wallet,
  Wrench,
  MessageSquare,
} from "lucide-react";
import "./adsidebar.css";
import { SidebarContext } from "../../../../../context/SidebarContext";
import { adminAuthService } from "../../../../../services/admin/adminlogin";
import { hasAdminAccess } from "../../../../../config/adminPermissions";
import ChangePasswordModal from "../ChangePasswordModal";

const sidebarNavItems = [
  {
    href: "/admin-dashboard",
    label: "Dashboard",
    icon: <LayoutGridIcon size={16} />,
    exact: true,
  },
  {
    key: "operations",
    label: "Operations",
    icon: <Wrench size={16} />,
    children: [
      {
        href: "/admin-dashboard/orders",
        label: "Repairs (Orders)",
        icon: <File size={15} />,
      },
      {
        href: "/admin-dashboard/logistics",
        label: "Logistics",
        icon: <Bike size={15} />,
      },
      {
        href: "/admin-dashboard/gadgets",
        label: "Gadgets List",
        icon: <Cog size={15} />,
      },
    ],
  },
  {
    key: "finances",
    label: "Finances",
    icon: <Wallet size={16} />,
    children: [
      {
        href: "/admin-dashboard/transactions",
        label: "Transactions",
        icon: <ArrowLeftRight size={15} />,
      },
      {
        href: "/admin-dashboard/fees",
        label: "Fee Configuration",
        icon: <Banknote size={15} />,
      },
      {
        href: "/admin-dashboard/requisitions",
        label: "Requisitions",
        icon: <FileSpreadsheet size={15} />,
      },
    ],
  },
  {
    key: "people_access",
    label: "People & Access",
    icon: <Users size={16} />,
    children: [
      {
        href: "/admin-dashboard/users",
        label: "Users",
        icon: <UserCircle size={15} />,
      },
      {
        href: "/admin-dashboard/engineers",
        label: "Engineers",
        icon: <UserCog size={15} />,
      },
      {
        href: "/admin-dashboard/staff",
        label: "Staff Members",
        icon: <Users size={15} />,
      },
      {
        href: "/admin-dashboard/roles",
        label: "Roles & Permissions",
        icon: <ShieldCheck size={15} />,
      },
    ],
  },
  {
    key: "growth_support",
    label: "Support & Growth",
    icon: <MessageSquare size={16} />,
    children: [
      {
        href: "/admin-dashboard/support",
        label: "Support Tickets",
        icon: <LifeBuoy size={15} />,
      },
      {
        href: "/admin-dashboard/business-enquiries",
        label: "Business Enquiries",
        icon: <Building2 size={15} />,
      },
      {
        href: "/admin-dashboard/waitlist",
        label: "Waitlist",
        icon: <ClipboardList size={15} />,
      },
    ],
  },
];

const AdSidebar = () => {
  const { isSidebarOpen, closeSidebar } = useContext(SidebarContext);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    if (typeof window !== "undefined") {
      const userJson = localStorage.getItem("staff") || localStorage.getItem("user");
      if (userJson) {
        try {
          return JSON.parse(userJson);
        } catch (e) {
          return null;
        }
      }
    }
    return null;
  });
  const [unreadSupportCount, setUnreadSupportCount] = useState(0);
  const [openGroups, setOpenGroups] = useState({});
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const activeGroup = sidebarNavItems.find(
      (item) =>
        Array.isArray(item.children) &&
        item.children.some(
          (child) =>
            pathname === child.href || pathname?.startsWith(`${child.href}/`)
        )
    );
    if (activeGroup?.key) {
      setOpenGroups((prev) =>
        prev[activeGroup.key] ? prev : { ...prev, [activeGroup.key]: true }
      );
    }
  }, [pathname]);

  useEffect(() => {
    const handleUnread = (e) => {
      if (pathname === "/admin-dashboard/support") {
        setUnreadSupportCount(0);
        return;
      }
      const delta = e.detail?.delta || 1;
      setUnreadSupportCount((prev) => Math.max(0, prev + delta));
    };
    const handleReset = () => {
      setUnreadSupportCount(0);
    };
    window.addEventListener("admin-support-unread", handleUnread);
    window.addEventListener("admin-support-unread-reset", handleReset);
    return () => {
      window.removeEventListener("admin-support-unread", handleUnread);
      window.removeEventListener("admin-support-unread-reset", handleReset);
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname === "/admin-dashboard/support") {
      setUnreadSupportCount(0);
    }
  }, [pathname]);

  useEffect(() => {
    const syncUser = () => {
      if (typeof window !== "undefined") {
        const userJson = localStorage.getItem("staff") || localStorage.getItem("user");
        if (userJson) {
          try {
            setCurrentUser(JSON.parse(userJson));
          } catch (err) {
            console.error("Failed to parse user from localStorage", err);
          }
        }
      }
    };

    syncUser();
    window.addEventListener("storage", syncUser);
    return () => window.removeEventListener("storage", syncUser);
  }, []);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await adminAuthService.logout();
      router.push("/");
    } catch (error) {
      console.error("Logout failed:", error);
      localStorage.clear();
      document.cookie = "staff_jwt=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      router.push("/");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const visibleNavItems = sidebarNavItems.reduce((acc, item) => {
    if (Array.isArray(item.children)) {
      const visibleChildren = item.children.filter((child) =>
        hasAdminAccess(currentUser, child.href)
      );
      if (visibleChildren.length > 0) {
        acc.push({ ...item, children: visibleChildren });
      }
      return acc;
    }

    if (
      item.href === "/admin-dashboard" ||
      item.href === "/dashboard" ||
      item.label?.toLowerCase() === "dashboard"
    ) {
      acc.push(item);
      return acc;
    }

    if (hasAdminAccess(currentUser, item.href)) {
      acc.push(item);
    }
    return acc;
  }, []);

  const toggleGroup = (key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          className="adsidebar-open-overlay active"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside className={`ad-sidebar ${isSidebarOpen ? "open" : "collapsed"}`}>
        {/* Brand Logo + Admin Portal Badge */}
        <div className="ad-sidebar-logo">
          <Link href="/admin-dashboard" onClick={closeSidebar}>
            <Image
              src={sidebarLogo}
              alt="TecNurx"
              width={140}
              height={27}
              priority
              style={{ width: "140px", height: "auto", display: "block" }}
            />
          </Link>
          <span className="ad-portal-badge">
            <ShieldCheck size={12} />
            <span>Admin Portal</span>
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="ad-sidebar-links">
          {visibleNavItems.map((item) => {
            if (Array.isArray(item.children)) {
              const hasActiveChild = item.children.some(
                (child) =>
                  pathname === child.href ||
                  pathname?.startsWith(`${child.href}/`)
              );
              const isOpen = Boolean(openGroups[item.key] || hasActiveChild);

              return (
                <div key={item.key} className="ad-sidebar-group">
                  <button
                    type="button"
                    className={`ad-sidebar-group-btn ${
                      hasActiveChild ? "has-active" : ""
                    }`}
                    onClick={() => toggleGroup(item.key)}
                    aria-expanded={isOpen}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    <ChevronDown
                      size={15}
                      className={`ad-sidebar-chevron ${isOpen ? "open" : ""}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="ad-sidebar-submenu">
                      {item.children.map((child) => {
                        const isChildActive =
                          pathname === child.href ||
                          pathname?.startsWith(`${child.href}/`);
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={isChildActive ? "active" : ""}
                            onClick={() => {
                              closeSidebar();
                              if (child.href === "/admin-dashboard/support") {
                                setUnreadSupportCount(0);
                              }
                            }}
                          >
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                              }}
                            >
                              {child.icon}
                              <span>{child.label}</span>
                            </span>
                            {child.href === "/admin-dashboard/support" &&
                              unreadSupportCount > 0 && (
                                <span
                                  style={{
                                    background: "#ef4444",
                                    color: "#ffffff",
                                    fontSize: "10px",
                                    fontWeight: "800",
                                    minWidth: "18px",
                                    height: "18px",
                                    borderRadius: "9px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    padding: "0 5px",
                                  }}
                                >
                                  {unreadSupportCount}
                                </span>
                              )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname?.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={isActive ? "active" : ""}
                onClick={() => {
                  closeSidebar();
                  if (item.href === "/admin-dashboard/support") {
                    setUnreadSupportCount(0);
                  }
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  {item.icon}
                  <span>{item.label}</span>
                </span>

                {item.href === "/admin-dashboard/support" &&
                  unreadSupportCount > 0 && (
                    <span
                      style={{
                        background: "#ef4444",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: "800",
                        minWidth: "18px",
                        height: "18px",
                        borderRadius: "9px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "0 5px",
                      }}
                    >
                      {unreadSupportCount}
                    </span>
                  )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="ad-sidebar-footer">
          <button
            type="button"
            className="ad-sidebar-footer-btn"
            onClick={() => {
              closeSidebar();
              setIsPasswordModalOpen(true);
            }}
          >
            <KeyRound size={15} />
            <span>Change Password</span>
          </button>

          <button
            type="button"
            className="ad-sidebar-footer-btn logout"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={15} />
            <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </aside>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </>
  );
};

export default AdSidebar;
