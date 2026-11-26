import { useAuth } from "design-system/lib/hook";

export function Settings() {
  const [credentials] = useAuth();

  const tvShowIcalUrl = new URL(
    `/ical/tvshow/${credentials.userId}`,
    window.location.origin,
  ).toString();

  return (
    <div class="join w-full">
      <input class="input input-bordered join-item" value={tvShowIcalUrl} readonly />
      <button class="btn join-item" onClick={() => navigator.clipboard.writeText(tvShowIcalUrl)}>
        Copy
      </button>
    </div>
  );
}
