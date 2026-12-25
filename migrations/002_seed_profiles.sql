insert into profiles (
  id, owner_key, is_sample, display_name, age, bio, city, vibe, distance_miles, interests, prompts, photo,
  pref_min_age, pref_max_age, pref_max_distance, pref_interests, age_confirmed, onboarded
) values
(
  'sample-maya', null, true, 'Maya', 22,
  'Always down for a thrift run, a cheap coffee, and a last-minute concert.',
  'Bushwick', 'Hangout', 2,
  array['Thrifting','Coffee','Concerts'],
  '[{"question":"Best hang","answer":"Digging crates, then splitting fries after."}]'::jsonb,
  '/photos/maya.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-jordan', null, true, 'Jordan', 27,
  'Co-op gamer who also cooks. Looking for a regular crew, not a one-off lobby.',
  'Queens', 'Chill', 6,
  array['Gaming','Food','Music'],
  '[{"question":"Add me if","answer":"You can lose a match and still want round two."}]'::jsonb,
  '/photos/jordan.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-priya', null, true, 'Priya', 19,
  'Anime nights, cafe sketches, and friends who actually text back.',
  'Manhattan', 'Curious', 4,
  array['Anime','Coffee','Art'],
  '[{"question":"Current obsession","answer":"A new series and the cafe that lets me sketch for hours."}]'::jsonb,
  '/photos/priya.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-leo', null, true, 'Leo', 26,
  'Skate after work, photo walks on weekends, always hunting the next show.',
  'Jersey City', 'Outdoors', 8,
  array['Skate','Concerts','Coffee'],
  '[{"question":"Weekend plan","answer":"A park session, then whatever show is cheap."}]'::jsonb,
  '/photos/leo.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-amara', null, true, 'Amara', 24,
  'Gym buddy energy. I like playlists, post-workout smoothies, and easy hangs.',
  'Harlem', 'Active', 7,
  array['Gym','Music','Dance'],
  '[{"question":"Looking for","answer":"A consistent gym friend and a concert buddy."}]'::jsonb,
  '/photos/amara.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-noah', null, true, 'Noah', 20,
  'Anime, ranked games, and late skate sessions. Easy to talk to.',
  'Williamsburg', 'Playful', 3,
  array['Anime','Gaming','Skate'],
  '[{"question":"Best hang","answer":"A co-op night that turns into a snack run."}]'::jsonb,
  '/photos/noah.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-sofia', null, true, 'Sofia', 28,
  'Thrift queen and movie-night planner. I bring the snacks.',
  'Park Slope', 'Cozy', 3,
  array['Thrifting','Movies','Coffee'],
  '[{"question":"Add me if","answer":"You like slow coffee and a movie we can roast."}]'::jsonb,
  '/photos/sofia.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-eli', null, true, 'Eli', 25,
  'Morning gym, evening games, weekend hikes. I show up.',
  'Astoria', 'Easygoing', 5,
  array['Gym','Gaming','Hiking'],
  '[{"question":"Looking for","answer":"Friends for lifts, raids, and a trail when the weather hits."}]'::jsonb,
  '/photos/eli.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-hana', null, true, 'Hana', 18,
  'Illustrator, anime fan, cafe regular. Happy to draw with company.',
  'LIC', 'Creative', 4,
  array['Art','Anime','Coffee'],
  '[{"question":"Current obsession","answer":"A sketchbook series and whatever episode everyone is talking about."}]'::jsonb,
  '/photos/hana.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-marcus', null, true, 'Marcus', 29,
  'Pickup basketball, gym sessions, and a playlist for the walk home.',
  'Bed-Stuy', 'Grounded', 4,
  array['Gym','Music','Food'],
  '[{"question":"Best hang","answer":"A run, then tacos with whoever is free."}]'::jsonb,
  '/photos/marcus.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-lena', null, true, 'Lena', 23,
  'Concert calendar is always full. Thrifting is the pregame.',
  'Hoboken', 'Social', 9,
  array['Concerts','Thrifting','Coffee'],
  '[{"question":"Weekend plan","answer":"A show, a late coffee, and friends who stay for the encore."}]'::jsonb,
  '/photos/lena.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-owen', null, true, 'Owen', 30,
  'Hikes, co-op games, and a dog named Maple. Low-drama hangs only.',
  'Fort Greene', 'Steady', 2,
  array['Hiking','Gaming','Coffee'],
  '[{"question":"Add me if","answer":"You like trails, snacks, and not taking games too seriously."}]'::jsonb,
  '/photos/owen.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-aisha', null, true, 'Aisha', 21,
  'Thrift flips, photo walks, and friends who will hit a random show.',
  'Bushwick', 'Bold', 5,
  array['Thrifting','Concerts','Art'],
  '[{"question":"Looking for","answer":"A local crew for markets, music, and cheap eats."}]'::jsonb,
  '/photos/aisha.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-diego', null, true, 'Diego', 27,
  'Skate park regular, fighting-game enjoyer, always down for food after.',
  'Sunnyside', 'Playful', 6,
  array['Skate','Gaming','Food'],
  '[{"question":"Best hang","answer":"A session, a rematch, then dumplings."}]'::jsonb,
  '/photos/diego.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-chloe', null, true, 'Chloe', 22,
  'Concert buddy with a real calendar. I buy the ticket and I show up.',
  'Cobble Hill', 'Bright', 3,
  array['Concerts','Movies','Coffee'],
  '[{"question":"Add me if","answer":"You actually want plans that leave the group chat."}]'::jsonb,
  '/photos/chloe.jpg', 18, 30, 25, '{}', true, true
),
(
  'sample-samira', null, true, 'Samira', 26,
  'Gym in the morning, music at night, always planning the next hang.',
  'Downtown BK', 'Active', 1,
  array['Gym','Music','Coffee'],
  '[{"question":"Weekend plan","answer":"A workout, a coffee run, then whatever show is nearby."}]'::jsonb,
  '/photos/samira.jpg', 18, 30, 25, '{}', true, true
)
on conflict (id) do nothing;
