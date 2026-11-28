import { goto } from "design-system/components/router";
import { clearRefreshToken } from "design-system/lib/auth";
import { useAuth } from "design-system/lib/hook";
import { useCallback } from "preact/hooks";
import { Settings as TVShowSettings } from "tvshow/components/settings";
import { Settings as GameSettings } from "game/components/settings";

export function User() {
  const [, setCredentials] = useAuth();

  const handleLogout = useCallback(async () => {
    clearRefreshToken();
    setCredentials({ token: "", expiration: 0n, userId: "" });
    goto("/login", true);
  }, []);

  return (
    <>
      <fieldset class="fieldset border-base-content/40 rounded-box border p-4">
        <legend class="fieldset-legend">TV Show</legend>
        <TVShowSettings />
      </fieldset>

      <fieldset class="fieldset border-base-content/40 rounded-box border p-4">
        <legend class="fieldset-legend">Game</legend>
        <GameSettings />
      </fieldset>

      <div class="h-4"></div>

      <button class="btn btn-error" onClick={handleLogout}>
        Logout
      </button>
    </>
  );
}
