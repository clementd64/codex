import { Pagination } from "design-system/components/pagination";
import { Redirect, useLocation } from "design-system/components/router";
import { useClient } from "design-system/lib/client";
import { useAsync } from "design-system/lib/hook";
import { useState } from "preact/hooks";
import { GameService } from "proto";

export function Search() {
  const client = useClient(GameService);

  const { searchParams, setSearchParams } = useLocation();
  const query = searchParams.get("q");

  const page = Number(searchParams.get("p") ?? 1);
  if (isNaN(page)) {
    return <Redirect to="/game/search" />;
  }

  const { loading, data } = useAsync(
    async (signal) => {
      if (!query) {
        return null;
      }

      return client.search({ query, page }, { signal });
    },
    [query, page, client],
  );

  const [input, setInput] = useState(query ?? "");

  return (
    <div class="grid gap-4">
      <form
        class="flex items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setSearchParams({ q: input, p: undefined });
        }}
      >
        <fieldset class="fieldset py-0">
          <input
            class="input"
            type="text"
            value={input}
            onInput={(e) => setInput(e.currentTarget.value)}
          />
        </fieldset>
        <div class="flex-1"></div>
        <button class="btn btn-primary" disabled={loading}>
          Search
        </button>
      </form>

      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-4">
        {data?.results.map((game) => (
          <div key={game.id} class="card image-full aspect-3/4 shadow-md">
            {game.cover ? (
              <figure>
                <img src={game.cover} alt="" />
              </figure>
            ) : null}

            <div class="card-body p-2">
              {game.platforms.length > 0 ? (
                <div class="flex flex-wrap gap-2">
                  {game.platforms.length > 0
                    ? game.platforms.map((v) => (
                        <div class="badge badge-sm">{v.abbreviation || v.name}</div>
                      ))
                    : null}
                </div>
              ) : null}

              <div class="mt-auto flex justify-between items-end">
                <h2 class="font-semibold text-base">{game.name}</h2>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Pagination
        class="m-auto"
        page={page}
        total={data?.totalPages}
        onNavigate={(page) => setSearchParams({ p: page })}
      />
    </div>
  );
}
