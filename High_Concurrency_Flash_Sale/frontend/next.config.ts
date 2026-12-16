import type { NextConfig } from "next";

import { demoOnly } from "./src/lib/environment";

const liveRedirects = {
  "/waiting-room": "/events",
  "/customer/dashboard": "/booking#orders",
  "/my-tickets": "/booking#tickets",
  "/my-tickets/orders": "/booking#orders",
  "/checkout/:orderId": "/booking#orders",
  "/checkin": "/booking#check-in",
  "/gate-scanner": "/booking#check-in",
  "/flash-sale/:id": "/flash-sale",
  "/admin": "/admin/events"
};

const nextConfig: NextConfig = {
  async redirects() {
    return demoOnly ? [] : Object.entries(liveRedirects).map(([source, destination]) => ({
      source, destination, permanent: false,
    }));
  },
  distDir: process.env.NEXT_PUBLIC_FLASHSTAGE_ENV === "test" ? ".next-test" : ".next",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
