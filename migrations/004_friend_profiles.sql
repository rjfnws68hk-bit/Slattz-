update profiles set
  display_name = 'Maya', age = 22,
  bio = 'Always down for a thrift run, a cheap coffee, and a last-minute concert.',
  city = 'Bushwick', vibe = 'Hangout', distance_miles = 2,
  interests = array['Thrifting','Coffee','Concerts'],
  prompts = '[{"question":"Best hang","answer":"Digging crates, then splitting fries after."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-maya';

update profiles set
  display_name = 'Jordan', age = 27,
  bio = 'Co-op gamer who also cooks. Looking for a regular crew, not a one-off lobby.',
  city = 'Queens', vibe = 'Chill', distance_miles = 6,
  interests = array['Gaming','Food','Music'],
  prompts = '[{"question":"Add me if","answer":"You can lose a match and still want round two."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-jordan';

update profiles set
  display_name = 'Priya', age = 19,
  bio = 'Anime nights, cafe sketches, and friends who actually text back.',
  city = 'Manhattan', vibe = 'Curious', distance_miles = 4,
  interests = array['Anime','Coffee','Art'],
  prompts = '[{"question":"Current obsession","answer":"A new series and the cafe that lets me sketch for hours."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-priya';

update profiles set
  display_name = 'Leo', age = 26,
  bio = 'Skate after work, photo walks on weekends, always hunting the next show.',
  city = 'Jersey City', vibe = 'Outdoors', distance_miles = 8,
  interests = array['Skate','Concerts','Coffee'],
  prompts = '[{"question":"Weekend plan","answer":"A park session, then whatever show is cheap."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-leo';

update profiles set
  display_name = 'Amara', age = 24,
  bio = 'Gym buddy energy. I like playlists, post-workout smoothies, and easy hangs.',
  city = 'Harlem', vibe = 'Active', distance_miles = 7,
  interests = array['Gym','Music','Dance'],
  prompts = '[{"question":"Looking for","answer":"A consistent gym friend and a concert buddy."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-amara';

update profiles set
  display_name = 'Noah', age = 20,
  bio = 'Anime, ranked games, and late skate sessions. Easy to talk to.',
  city = 'Williamsburg', vibe = 'Playful', distance_miles = 3,
  interests = array['Anime','Gaming','Skate'],
  prompts = '[{"question":"Best hang","answer":"A co-op night that turns into a snack run."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-noah';

update profiles set
  display_name = 'Sofia', age = 28,
  bio = 'Thrift queen and movie-night planner. I bring the snacks.',
  city = 'Park Slope', vibe = 'Cozy', distance_miles = 3,
  interests = array['Thrifting','Movies','Coffee'],
  prompts = '[{"question":"Add me if","answer":"You like slow coffee and a movie we can roast."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-sofia';

update profiles set
  display_name = 'Eli', age = 25,
  bio = 'Morning gym, evening games, weekend hikes. I show up.',
  city = 'Astoria', vibe = 'Easygoing', distance_miles = 5,
  interests = array['Gym','Gaming','Hiking'],
  prompts = '[{"question":"Looking for","answer":"Friends for lifts, raids, and a trail when the weather hits."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-eli';

update profiles set
  display_name = 'Hana', age = 18,
  bio = 'Illustrator, anime fan, cafe regular. Happy to draw with company.',
  city = 'LIC', vibe = 'Creative', distance_miles = 4,
  interests = array['Art','Anime','Coffee'],
  prompts = '[{"question":"Current obsession","answer":"A sketchbook series and whatever episode everyone is talking about."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-hana';

update profiles set
  display_name = 'Marcus', age = 29,
  bio = 'Pickup basketball, gym sessions, and a playlist for the walk home.',
  city = 'Bed-Stuy', vibe = 'Grounded', distance_miles = 4,
  interests = array['Gym','Music','Food'],
  prompts = '[{"question":"Best hang","answer":"A run, then tacos with whoever is free."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-marcus';

update profiles set
  display_name = 'Lena', age = 23,
  bio = 'Concert calendar is always full. Thrifting is the pregame.',
  city = 'Hoboken', vibe = 'Social', distance_miles = 9,
  interests = array['Concerts','Thrifting','Coffee'],
  prompts = '[{"question":"Weekend plan","answer":"A show, a late coffee, and friends who stay for the encore."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-lena';

update profiles set
  display_name = 'Owen', age = 30,
  bio = 'Hikes, co-op games, and a dog named Maple. Low-drama hangs only.',
  city = 'Fort Greene', vibe = 'Steady', distance_miles = 2,
  interests = array['Hiking','Gaming','Coffee'],
  prompts = '[{"question":"Add me if","answer":"You like trails, snacks, and not taking games too seriously."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-owen';

update profiles set
  display_name = 'Aisha', age = 21,
  bio = 'Thrift flips, photo walks, and friends who will hit a random show.',
  city = 'Bushwick', vibe = 'Bold', distance_miles = 5,
  interests = array['Thrifting','Concerts','Art'],
  prompts = '[{"question":"Looking for","answer":"A local crew for markets, music, and cheap eats."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-aisha';

update profiles set
  display_name = 'Diego', age = 27,
  bio = 'Skate park regular, fighting-game enjoyer, always down for food after.',
  city = 'Sunnyside', vibe = 'Playful', distance_miles = 6,
  interests = array['Skate','Gaming','Food'],
  prompts = '[{"question":"Best hang","answer":"A session, a rematch, then dumplings."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-diego';

update profiles set
  display_name = 'Chloe', age = 22,
  bio = 'Concert buddy with a real calendar. I buy the ticket and I show up.',
  city = 'Cobble Hill', vibe = 'Bright', distance_miles = 3,
  interests = array['Concerts','Movies','Coffee'],
  prompts = '[{"question":"Add me if","answer":"You actually want plans that leave the group chat."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-chloe';

update profiles set
  display_name = 'Samira', age = 26,
  bio = 'Gym in the morning, music at night, always planning the next hang.',
  city = 'Downtown BK', vibe = 'Active', distance_miles = 1,
  interests = array['Gym','Music','Coffee'],
  prompts = '[{"question":"Weekend plan","answer":"A workout, a coffee run, then whatever show is nearby."}]'::jsonb,
  pref_min_age = 18, pref_max_age = 30
where id = 'sample-samira';

update profiles set
  bio = 'New here and looking for friends nearby who share my interests.',
  vibe = 'Open',
  interests = array['Coffee','Music','Gaming'],
  prompts = '[{"question":"Best hang","answer":"Something easy, nearby, and actually fun."}]'::jsonb,
  pref_min_age = 18,
  pref_max_age = 30
where is_sample = false
  and bio = 'New here, easy to talk to, always up for a good plan.';
