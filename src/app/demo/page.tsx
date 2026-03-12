import { Metadata } from "next";
import { Suspense } from "react";
import WidgetLoader from "./widget-loader";

export const metadata: Metadata = {
  title: "Widget Demo - Chaster",
};

export default function DemoPage() {
  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}>
      {/* Nav */}
      <nav style={{ background: "white", borderBottom: "1px solid #e2e8f0", padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10 }}>
        <span style={{ fontSize: 20, fontWeight: 700, color: "#4f46e5" }}>TechCorp</span>
        <div style={{ display: "flex", gap: 24 }}>
          <a href="#features" style={{ color: "#64748b", textDecoration: "none", fontSize: 14, fontWeight: 500 }}>Features</a>
          <a href="#pricing" style={{ color: "#64748b", textDecoration: "none", fontSize: 14, fontWeight: 500 }}>Pricing</a>
          <a href="#testimonials" style={{ color: "#64748b", textDecoration: "none", fontSize: 14, fontWeight: 500 }}>Testimonials</a>
        </div>
      </nav>

      {/* Demo Note */}
      <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 10, padding: "16px 24px", margin: "24px auto", maxWidth: 700, textAlign: "center" }}>
        <p style={{ color: "#92400e", fontSize: 14, margin: 0 }}>
          <strong>Demo Mode:</strong> This simulates a customer website with the Chaster chat widget.
          Click the <strong>chat bubble</strong> in the bottom-right corner.
          Add your Company ID to the URL: <code style={{ background: "#fde68a", padding: "2px 6px", borderRadius: 4, fontSize: 12 }}>/demo?company_id=YOUR_ID</code> (find it in Settings &gt; Company).
        </p>
      </div>

      {/* Hero */}
      <div style={{ background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)", color: "white", padding: "80px 24px", textAlign: "center" }}>
        <div style={{ display: "inline-block", background: "rgba(255,255,255,0.2)", padding: "6px 16px", borderRadius: 20, fontSize: 14, fontWeight: 500, marginBottom: 24 }}>
          Trusted by 500+ companies
        </div>
        <h1 style={{ fontSize: 48, fontWeight: 700, marginBottom: 16, letterSpacing: -1 }}>
          Build better products, faster.
        </h1>
        <p style={{ fontSize: 20, opacity: 0.9, maxWidth: 600, margin: "0 auto 32px", lineHeight: 1.6 }}>
          TechCorp helps teams collaborate, ship code, and delight customers with modern developer tools.
        </p>
        <button style={{ display: "inline-block", background: "white", color: "#4f46e5", padding: "12px 32px", borderRadius: 10, fontSize: 16, fontWeight: 600, border: "none", cursor: "pointer" }}>
          Get Started Free
        </button>
      </div>

      {/* Features */}
      <div id="features" style={{ maxWidth: 1000, margin: "0 auto", padding: "64px 24px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: 12, color: "#0f172a" }}>
          Why teams love TechCorp
        </h2>
        <p style={{ fontSize: 16, color: "#64748b", lineHeight: 1.7, marginBottom: 32 }}>
          Everything you need to build, deploy, and scale your applications.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
          {[
            { icon: "⚡", title: "Lightning Fast", desc: "Deploy in seconds with our global edge network. Zero cold starts." },
            { icon: "🔒", title: "Enterprise Security", desc: "SOC 2 compliant with end-to-end encryption and RBAC." },
            { icon: "📊", title: "Real-time Analytics", desc: "Monitor performance and get instant alerts with built-in observability." },
            { icon: "🤝", title: "Team Collaboration", desc: "Review code, share environments, and communicate seamlessly." },
            { icon: "🔌", title: "Powerful Integrations", desc: "Connect with GitHub, Slack, Jira, and 200+ other tools." },
            { icon: "💬", title: "24/7 Live Support", desc: "Chat with our team anytime — try the widget on this page!" },
          ].map((f) => (
            <div key={f.title} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 12, padding: 24 }}>
              <div style={{ width: 40, height: 40, background: "#eef2ff", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 16, fontSize: 20 }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, color: "#0f172a" }}>{f.title}</h3>
              <p style={{ fontSize: 14, color: "#64748b", margin: 0, lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Pricing */}
      <div id="pricing" style={{ maxWidth: 1000, margin: "0 auto", padding: "64px 24px", textAlign: "center" }}>
        <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: 12, color: "#0f172a" }}>
          Simple, transparent pricing
        </h2>
        <p style={{ fontSize: 16, color: "#64748b", marginBottom: 32 }}>No hidden fees. Start free.</p>
        <div style={{ background: "white", border: "2px solid #4f46e5", borderRadius: 16, padding: 40, maxWidth: 400, margin: "0 auto", textAlign: "center" }}>
          <div style={{ fontSize: 48, fontWeight: 700, color: "#4f46e5" }}>
            $29<span style={{ fontSize: 16, color: "#94a3b8" }}>/mo</span>
          </div>
          <ul style={{ listStyle: "none", textAlign: "left", margin: "24px 0", padding: 0 }}>
            {["Unlimited deployments", "5 team members", "Custom domains", "Priority chat support", "99.99% uptime SLA", "Advanced analytics"].map((item) => (
              <li key={item} style={{ padding: "8px 0", fontSize: 14, color: "#475569", borderBottom: "1px solid #f1f5f9" }}>
                <span style={{ color: "#4f46e5", fontWeight: 700, marginRight: 8 }}>✓</span>
                {item}
              </li>
            ))}
          </ul>
          <button style={{ background: "#4f46e5", color: "white", padding: "12px 32px", borderRadius: 10, fontSize: 16, fontWeight: 600, border: "none", cursor: "pointer" }}>
            Start Free Trial
          </button>
        </div>
      </div>

      {/* Testimonials */}
      <div id="testimonials" style={{ maxWidth: 1000, margin: "0 auto", padding: "64px 24px" }}>
        <h2 style={{ fontSize: 32, fontWeight: 700, marginBottom: 24, color: "#0f172a" }}>
          What our customers say
        </h2>
        {[
          { quote: "TechCorp transformed how our team ships products. The live chat support is incredible.", author: "Sarah Chen", role: "CTO, StartupXYZ" },
          { quote: "We migrated our entire infrastructure in a weekend. The developer experience is unmatched.", author: "James Park", role: "Lead Engineer, DataFlow Inc." },
        ].map((t) => (
          <div key={t.author} style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: 12, padding: 24, marginBottom: 16 }}>
            <p style={{ fontStyle: "italic", fontSize: 16, color: "#475569", lineHeight: 1.7, marginBottom: 16 }}>
              &ldquo;{t.quote}&rdquo;
            </p>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#0f172a", margin: 0 }}>{t.author}</p>
            <p style={{ fontSize: 13, color: "#94a3b8", margin: 0 }}>{t.role}</p>
          </div>
        ))}
      </div>

      {/* Footer */}
      <footer style={{ background: "#0f172a", color: "white", padding: "48px 24px", textAlign: "center" }}>
        <p style={{ color: "#94a3b8", fontSize: 14, margin: 0 }}>
          &copy; 2026 TechCorp Inc. — Demo website for testing the Chaster chat widget.
        </p>
      </footer>

      {/*
        The widget loads your Company ID from the URL: /demo?company_id=YOUR_ID
        Find your Company ID at: Dashboard > Settings > Company > Company ID
      */}
      <Suspense>
        <WidgetLoader />
      </Suspense>
    </div>
  );
}
