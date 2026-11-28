import { useClient } from "design-system/lib/client";
import { useAsync } from "design-system/lib/hook";
import { Select } from "design-system/components/select";
import { GameService } from "proto";
import { useState } from "preact/hooks";

export function Settings() {
  const client = useClient(GameService);
  const [flag, reload] = useState(0);

  const { loading, data } = useAsync(
    async (signal) => {
      return client.listPlatforms({}, { signal });
    },
    [client, flag],
  );

  if (loading) {
    return null;
  }

  return (
    <>
      <fieldset class="fieldset p-0">
        <legend class="fieldset-legend pt-0">Platforms</legend>
        <div class="flex flex-wrap gap-2">
          {data?.platforms
            .filter((v) => v.added)
            .map((v) => (
              <button
                key={v.id.toString()}
                class="badge hover:badge-error"
                onClick={async () => {
                  await client.deletePlatform({ platformId: v.id });
                  reload((value) => value + 1);
                }}
              >
                {v.name} <span class="icon-[mdi--close] text-xs"></span>
              </button>
            ))}
        </div>
        <Select
          completion={(input) =>
            data?.platforms
              .filter((v) => !v.added && v.name.toLowerCase().includes(input.toLowerCase()))
              .map((v) => v.name) ?? []
          }
          onSelect={async (platform) => {
            const p = data?.platforms.find((v) => v.name === platform);
            if (!p) return;
            await client.addPlatform({ platformId: p.id });
            reload((value) => value + 1);
          }}
        />
      </fieldset>
    </>
  );
}
