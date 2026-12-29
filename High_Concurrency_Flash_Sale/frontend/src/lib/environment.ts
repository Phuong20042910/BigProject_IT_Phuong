const environment = process.env.NEXT_PUBLIC_FLASHSTAGE_ENV
  ?? (process.env.NODE_ENV === "development" ? "development" : "production");

export const qaAvailable = environment === "development" || environment === "test";

export const demoOnly = qaAvailable && process.env.NEXT_PUBLIC_FLASHSTAGE_DEMO === "true";
