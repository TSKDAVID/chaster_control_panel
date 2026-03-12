import { fetchPlatformConfig } from "../queries";
import ConfigEditor from "./config-editor";

const defaultConfigs = [
  { key: "maintenance_mode", label: "Maintenance Mode", type: "boolean", description: "When enabled, the platform shows a maintenance page." },
  { key: "signup_enabled", label: "Signup Enabled", type: "boolean", description: "Allow new companies to sign up." },
  { key: "max_staff_per_company", label: "Max Staff per Company", type: "number", description: "Maximum number of staff members a company can have." },
  { key: "default_widget_color", label: "Default Widget Color", type: "string", description: "Default color for new widget installations." },
  { key: "announcement_banner", label: "Global Banner", type: "string", description: "Show a banner message on all dashboards (blank to hide)." },
];

export default async function ConfigPage() {
  const configs = await fetchPlatformConfig();
  const configMap = Object.fromEntries(configs.map((c) => [c.key, c.value]));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Platform Config</h1>
        <p className="mt-1 text-sm text-neutral-500">Global settings that affect the entire platform.</p>
      </div>
      <ConfigEditor defaults={defaultConfigs} initialValues={configMap} />
    </div>
  );
}
