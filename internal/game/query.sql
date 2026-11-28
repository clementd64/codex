-- name: SearchGame :many
with user_platforms as (
    select array(
        select platform_id from game.user_platform where user_id = @user_id
    ) as platform_ids
), games as (
    select game.id, game.name,
        coalesce(nullif(game.localizations->'EU'->>'cover_image_id', ''), game.cover_image_id, '')::text as cover_image_id,
        game.publisher_ids, game.developer_ids, game.platform_ids, game.first_release_date,
        word_similarity(@query::text, game.search_names) as similarity,
        ceil(count(*) over ()::numeric / @_limit)::bigint as total_pages
    from igdb.main_game as game
    cross join user_platforms
    where @query::text <% game.search_names
        and (
            cardinality(user_platforms.platform_ids) = 0
            or game.platform_ids && user_platforms.platform_ids
        )
    order by similarity desc, game.name, game.id
    limit @_limit offset @_offset
)
select game.id, game.name, game.cover_image_id, game.first_release_date,
    (array_agg(coalesce(nullif(platform.abbreviation, ''), platform.name)) filter (where platform.id is not null))::text[] as platforms,
    game.total_pages
from games as game
left join igdb.platform as platform on platform.id = any(game.platform_ids)
group by game.id, game.name, game.cover_image_id, game.first_release_date, game.similarity, game.total_pages
order by game.similarity desc, game.name, game.id;

-- name: ListPlatform :many
select id, name, abbreviation, (user_platform.platform_id is not null)::boolean as added
from igdb.platform
left join game.user_platform on platform.id = user_platform.platform_id and user_platform.user_id = @user_id
order by name;

-- name: AddPlatform :exec
insert into game.user_platform (user_id, platform_id) values (@user_id, @platform_id);

-- name: DeletePlatform :exec
delete from game.user_platform where user_id = @user_id and platform_id = @platform_id;
