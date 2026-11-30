"use client";

import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      toastOptions={{
        style: {
          background: "#fffcf8",
          color: "#1b2433",
          border: "1px solid #e4ddd0",
          borderRadius: "16px",
        },
      }}
    />
  );
}
