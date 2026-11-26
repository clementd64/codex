-- name: UpsertPlatforms :exec
insert into igdb.platform (id, updated_at, name, abbreviation, logo_image_id)
select id, to_timestamp(updated_at), name, abbreviation, nullif(logo_image_id, '')
from rows from (
    unnest(@ids::bigint[]),
    unnest(@updated_ats::bigint[]),
    unnest(@names::text[]),
    unnest(@abbreviations::text[]),
    unnest(@logo_image_ids::text[])
) as batch(id, updated_at, name, abbreviation, logo_image_id)
on conflict (id) do update set
    updated_at = excluded.updated_at,
    name = excluded.name,
    abbreviation = excluded.abbreviation,
    logo_image_id = excluded.logo_image_id,
    synced_at = now();

-- name: UpsertCompanies :exec
insert into igdb.company (id, updated_at, name, country)
select id, to_timestamp(updated_at), name, nullif(country, 0)
from rows from (
    unnest(@ids::bigint[]), unnest(@updated_ats::bigint[]), unnest(@names::text[]), unnest(@countries::int[])
) as batch(id, updated_at, name, country)
on conflict (id) do update set
    updated_at = excluded.updated_at,
    name = excluded.name,
    country = excluded.country,
    synced_at = now();

-- name: UpsertFranchises :exec
insert into igdb.franchise (id, updated_at, name)
select id, to_timestamp(updated_at), name
from rows from (unnest(@ids::bigint[]), unnest(@updated_ats::bigint[]), unnest(@names::text[])) as batch(id, updated_at, name)
on conflict (id) do update set
    updated_at = excluded.updated_at,
    name = excluded.name,
    synced_at = now();

-- name: UpsertGames :exec
insert into igdb.game (
    id, updated_at, name, summary, first_release_date, cover_image_id,
    platform_ids, main_franchise_id, franchise_ids, type, status,
    parent_game_id, related_game_ids, developer_ids, publisher_ids, localizations
)
select id, to_timestamp(updated_at), name, nullif(summary, ''), to_timestamp(nullif(first_release_date, 0)), nullif(cover_image_id, ''),
       coalesce(platform_ids, '{}'::bigint[]), nullif(main_franchise_id, 0),
       coalesce(franchise_ids, '{}'::bigint[]), type, nullif(status, ''),
       nullif(parent_game_id, 0),
       coalesce(related_game_ids, '{}'::bigint[]),
       coalesce(developer_ids, '{}'::bigint[]), coalesce(publisher_ids, '{}'::bigint[]),
       coalesce(nullif(localizations, 'null'::jsonb), '{}'::jsonb)
from jsonb_to_recordset(@games::jsonb) as batch(
    id bigint, updated_at bigint, name text, summary text, first_release_date bigint, cover_image_id text,
    platform_ids bigint[], main_franchise_id bigint, franchise_ids bigint[], type text, status text,
    parent_game_id bigint, related_game_ids bigint[],
    developer_ids bigint[], publisher_ids bigint[], localizations jsonb
)
on conflict (id) do update set
    updated_at = excluded.updated_at,
    name = excluded.name,
    first_release_date = excluded.first_release_date,
    cover_image_id = excluded.cover_image_id,
    platform_ids = excluded.platform_ids,
    main_franchise_id = excluded.main_franchise_id,
    franchise_ids = excluded.franchise_ids,
    type = excluded.type,
    status = excluded.status,
    parent_game_id = excluded.parent_game_id,
    related_game_ids = excluded.related_game_ids,
    developer_ids = excluded.developer_ids,
    publisher_ids = excluded.publisher_ids,
    summary = excluded.summary,
    localizations = excluded.localizations,
    synced_at = now();

-- name: MaxPlatformUpdatedAt :one
select coalesce(extract(epoch from max(updated_at)), 0)::bigint from igdb.platform;

-- name: MaxCompanyUpdatedAt :one
select coalesce(extract(epoch from max(updated_at)), 0)::bigint from igdb.company;

-- name: MaxFranchiseUpdatedAt :one
select coalesce(extract(epoch from max(updated_at)), 0)::bigint from igdb.franchise;

-- name: MaxGameUpdatedAt :one
select coalesce(extract(epoch from max(updated_at)), 0)::bigint from igdb.game;
