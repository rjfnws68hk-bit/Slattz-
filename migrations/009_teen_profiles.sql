insert into profiles (
  id, owner_key, is_sample, display_name, age, bio, city, vibe, distance_miles, interests, prompts, photo,
  pref_min_age, pref_max_age, pref_max_distance, pref_interests, age_confirmed, onboarded
) values
(
  'sample-teen-mina', null, true, 'Mina', 13,
  'Music playlists, sketching, and friends who actually show up.',
  'Park Slope', 'Creative', 2,
  array['Music','Art','Anime'],
  '[{"question":"Best hang","answer":"A playlist swap and drawing at the park."}]'::jsonb,
  '/avatars/teen-mina.svg', 13, 15, 25, '{}', true, true
),
(
  'sample-teen-jay', null, true, 'Jay', 14,
  'Pickup basketball, co-op games, and weekend skate sessions.',
  'Bed-Stuy', 'Active', 4,
  array['Sports','Gaming','Skate'],
  '[{"question":"Looking for","answer":"A regular crew for hoops and games."}]'::jsonb,
  '/avatars/teen-jay.svg', 13, 15, 25, '{}', true, true
),
(
  'sample-teen-rio', null, true, 'Rio', 15,
  'Anime nights, boba runs, and easy hangs after school.',
  'Flushing', 'Chill', 6,
  array['Anime','Boba','Gaming'],
  '[{"question":"Current obsession","answer":"A new series and the boba shop nearby."}]'::jsonb,
  '/avatars/teen-rio.svg', 13, 15, 25, '{}', true, true
),
(
  'sample-teen-nia', null, true, 'Nia', 15,
  'Art club, coffee after school, and friends who like making stuff.',
  'Astoria', 'Curious', 5,
  array['Art','Coffee','Music'],
  '[{"question":"Best hang","answer":"A cafe table, snacks, and a shared sketchbook."}]'::jsonb,
  '/avatars/teen-nia.svg', 13, 15, 25, '{}', true, true
),
(
  'sample-teen-omar', null, true, 'Omar', 14,
  'Soccer practice, music on the walk home, always down for a game.',
  'Queens', 'Friendly', 7,
  array['Sports','Music','Gaming'],
  '[{"question":"Weekend plan","answer":"A match, then games with whoever is free."}]'::jsonb,
  '/avatars/teen-omar.svg', 13, 15, 25, '{}', true, true
),
(
  'sample-teen-lulu', null, true, 'Lulu', 13,
  'Skateboarding, anime, and friends who keep plans simple.',
  'Williamsburg', 'Playful', 3,
  array['Skate','Anime','Art'],
  '[{"question":"Add me if","answer":"You want a skate session and a snack after."}]'::jsonb,
  '/avatars/teen-lulu.svg', 13, 15, 25, '{}', true, true
),
(
  'sample-teen-kai', null, true, 'Kai', 16,
  'Skate after school, gaming at night, always planning the next hang.',
  'Bushwick', 'Easygoing', 3,
  array['Skate','Gaming','Music'],
  '[{"question":"Best hang","answer":"A park session, then co-op if people are around."}]'::jsonb,
  '/avatars/teen-kai.svg', 16, 17, 25, '{}', true, true
),
(
  'sample-teen-zoe', null, true, 'Zoe', 16,
  'Boba runs, art projects, and friends who text back.',
  'Manhattan', 'Bright', 4,
  array['Boba','Art','Coffee'],
  '[{"question":"Looking for","answer":"Someone to grab boba and work on art."}]'::jsonb,
  '/avatars/teen-zoe.svg', 16, 17, 25, '{}', true, true
),
(
  'sample-teen-ash', null, true, 'Ash', 17,
  'Basketball, playlists, and low-drama hangs nearby.',
  'Harlem', 'Steady', 5,
  array['Sports','Music','Gaming'],
  '[{"question":"Weekend plan","answer":"A pickup game and food after."}]'::jsonb,
  '/avatars/teen-ash.svg', 16, 17, 25, '{}', true, true
),
(
  'sample-teen-remy', null, true, 'Remy', 17,
  'Anime, coffee shops, and friends for a chill afternoon.',
  'Jersey City', 'Calm', 8,
  array['Anime','Coffee','Music'],
  '[{"question":"Current obsession","answer":"A long series and a quiet cafe."}]'::jsonb,
  '/avatars/teen-remy.svg', 16, 17, 25, '{}', true, true
),
(
  'sample-teen-bea', null, true, 'Bea', 16,
  'Drawing, skate clips, and friends who like creative stuff.',
  'LIC', 'Creative', 4,
  array['Art','Skate','Anime'],
  '[{"question":"Best hang","answer":"Sketching at the park, then a short skate."}]'::jsonb,
  '/avatars/teen-bea.svg', 16, 17, 25, '{}', true, true
),
(
  'sample-teen-nico', null, true, 'Nico', 17,
  'Gaming nights, sports highlights, and a boba run if people are free.',
  'Sunnyside', 'Friendly', 6,
  array['Gaming','Sports','Boba'],
  '[{"question":"Add me if","answer":"You want a co-op night that actually happens."}]'::jsonb,
  '/avatars/teen-nico.svg', 16, 17, 25, '{}', true, true
)
on conflict (id) do nothing;
