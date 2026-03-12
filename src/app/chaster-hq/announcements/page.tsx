import { fetchAnnouncements } from "../queries";
import AnnouncementsManager from "./announcements-manager";

export default async function AnnouncementsPage() {
  const announcements = await fetchAnnouncements();
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Announcements</h1>
        <p className="mt-1 text-sm text-neutral-500">Send system-wide or company-targeted announcements.</p>
      </div>
      <AnnouncementsManager announcements={announcements} />
    </div>
  );
}
