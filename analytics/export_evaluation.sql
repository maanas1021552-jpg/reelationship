-- Run privately as a project operator and keep the resulting CSV out of Git.
select pair_key,
  to_char(displayed_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as displayed_at,
  to_char(responded_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as responded_at,
  film_overlap, ranked_film_overlap, genre_overlap, liked
from reelationship_analytics.recommendation_evaluation e
where displayed_at <= now() - interval '7 days'
order by e.displayed_at, e.responded_at;
