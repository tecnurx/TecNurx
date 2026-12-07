export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/coming-soon",
          "/dashboard",
          "/admin-dashboard",
          "/engineer-dashboard",
          "/staff-login",
          "/engineer-login",
        ],
      },
    ],
    sitemap: "https://tecnurx.com/sitemap.xml",
  };
}
