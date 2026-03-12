"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

export default function WidgetLoader() {
  const searchParams = useSearchParams();
  const companyId = searchParams.get("company_id") ?? "YOUR_COMPANY_ID_HERE";

  useEffect(() => {
    // Remove any existing widget
    const existing = document.getElementById("chaster-widget-host");
    if (existing) existing.remove();

    const oldScript = document.getElementById("chaster-widget-script");
    if (oldScript) oldScript.remove();

    const script = document.createElement("script");
    script.id = "chaster-widget-script";
    script.src = "/widget.js";
    script.setAttribute("data-company-id", companyId);
    document.body.appendChild(script);

    return () => {
      script.remove();
      const host = document.getElementById("chaster-widget-host");
      if (host) host.remove();
    };
  }, [companyId]);

  return null;
}
