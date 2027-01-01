"""Content for the city guides, the direction pages and the FAQ page.

Edit the words here, then run:  python3 tools/build_pages.py
Venue facts were checked in November 2026. Re-check hours before each season.
Day-of-week notes assume the locked pattern: westbound leaves Chicago on a Sunday,
eastbound leaves Santa Monica on a Tuesday.
"""

CHECKED = "November 2026"

# Each city: slug, display name, heading font (brand guide), when we're there, the hotel(s),
# an intro, then sections of picks. A pick is (name, where, why).
CITIES = [
  {
    "slug": "chicago", "name": "Chicago", "state": "Illinois", "font": "Monoton",
    "title": "Chicago Athletic Association: where to eat, drink and explore",
    "desc": "Your Route 66 Pickleball Tour night in Chicago: inside the Chicago Athletic Association, plus food, blues and sights a short walk from Millennium Park.",
    "when": [("Westbound", "Day 1 (Sunday) — arrival, Kickoff Reception 7:00–9:00 pm"),
             ("Eastbound", "Day 10 (Thursday) — Farewell Happy Hour, then your last night")],
    "hotels": [("Chicago Athletic Association", "12 S. Michigan Ave., across from Millennium Park",
                "An 1893 Venetian Gothic gentlemen's club turned hotel. The Route 66 BEGIN sign is a three-minute walk away.")],
    "intro": "You're on Michigan Avenue with Millennium Park and the Art Institute across the street. Everything below is walkable, and the hotel itself could fill your whole evening.",
    "sections": [
      ("Inside the hotel", [
        ("Cindy's", "13th-floor rooftop", "Glass-roofed dining room and terrace looking straight over Millennium Park to the lake. Book ahead for dinner; the bar is the easier way in."),
        ("Cherry Circle Room", "In the hotel", "The club's old dining room, back in business with a menu drawn from a century of its own menus."),
        ("Milk Room", "In the hotel", "An eight-seat bar pouring rare and vintage spirits. Tiny, so reserve."),
        ("Game Room", "In the hotel", "Billiards, bocce, shuffleboard and a long bar — a good place to find the rest of the tour."),
      ]),
      ("Dinner nearby", [
        ("The Gage", "24 S. Michigan Ave. — next door", "A gastropub with one of the Loop's best burgers and a long list of creative comfort food."),
        ("Acanto", "18 S. Michigan Ave. — next door", "Italian from the same team as The Gage, steps from the park."),
        ("The Walnut Room", "Macy's on State Street — about 6 minutes on foot", "Chicago's grand old department-store dining room, famous for its chicken pot pie."),
      ]),
      ("After dinner", [
        ("Buddy Guy's Legends", "700 S. Wabash Ave. — about 15 minutes on foot", "The city's best-known blues club, live music every night."),
        ("Symphony Center", "220 S. Michigan Ave. — 3 minutes on foot", "Home of the Chicago Symphony Orchestra. Check the calendar before you fly."),
        ("The Theatre District", "Around State and Randolph — about 10 minutes on foot", "Touring Broadway shows and the Chicago Theatre's famous marquee."),
      ]),
      ("See and do", [
        ("Millennium Park and Cloud Gate", "Across the street", "\"The Bean,\" Crown Fountain and the Pritzker Pavilion. Lovely at dusk."),
        ("The Art Institute of Chicago", "Across the street", "One of the world's great museums. Arrive early on Day 1 and give it two hours."),
        ("Chicago Architecture Center river cruise", "Departs at Michigan Ave. and the river — about 15 minutes on foot", "The classic 90-minute look at the skyline from the water."),
        ("The Route 66 BEGIN sign", "Adams St. at Michigan Ave. — 3 minutes on foot", "Where the whole road starts. We take the group photo here together."),
      ]),
    ],
    "tips": ["The hotel adds a nightly resort fee that includes skip-the-line entry to Cindy's — ask at the desk.",
             "O'Hare and Midway both connect to the Loop by the L train; a cab or rideshare is easier with luggage."],
  },
  {
    "slug": "st-louis", "name": "St. Louis", "state": "Missouri", "font": "Chango",
    "title": "St. Louis Central West End: where to eat, drink and explore",
    "desc": "Your Route 66 Pickleball Tour night in St. Louis at the Chase Park Plaza: dinner, drinks and sights in the Central West End, your tour directors' home neighborhood.",
    "when": [("Westbound", "Day 2 (Monday) — after the morning session and the drive down from Chicago"),
             ("Eastbound", "Day 9 (Wednesday) — after the Ozarks and the big river")],
    "hotels": [("Royal Sonesta Chase Park Plaza", "212 N. Kingshighway Blvd., Central West End",
                "A 1920s landmark across the street from Forest Park, with its own cinema, steakhouse and pool-side bar.")],
    "intro": "Welcome to our neighborhood — Mike and Trina live a few blocks away. The Central West End is the city's most walkable dining district, and Forest Park, one of the largest city parks in the country, is across the street.",
    "sections": [
      ("Inside the hotel", [
        ("The Tenderloin Room", "In the hotel", "A St. Louis steakhouse institution, all dark wood and white tablecloths."),
        ("Chase Club", "In the hotel", "Gastropub menu, a big bar and a patio by the pool with an outdoor fireplace."),
        ("Chase Park Plaza Cinemas", "In the hotel", "A real movie theater downstairs. Catch a film after dinner without stepping outside."),
      ]),
      ("Dinner nearby", [
        ("Brasserie by Niche", "4580 Laclede Ave. — about 5 minutes on foot", "A French bistro from one of the city's best chefs: steak frites, mussels, roast chicken."),
        ("Bar Italia", "13 Maryland Plaza — about 5 minutes on foot", "A neighborhood Italian fixture with a big sidewalk patio."),
        ("Vicia", "Cortex district — a short ride", "Vegetable-forward tasting menus, recognized nationally. Worth a reservation."),
      ]),
      ("A Route 66 detour", [
        ("Ted Drewes Frozen Custard", "6726 Chippewa St. — about 15 minutes by car", "On old Route 66 since the 1940s. Order a \"concrete\" — it's served upside down to prove how thick it is."),
      ]),
      ("See and do", [
        ("Forest Park", "Across the street", "Home of the 1904 World's Fair. The Saint Louis Art Museum, the Zoo and the Missouri History Museum are all inside and free to enter."),
        ("Cathedral Basilica of Saint Louis", "4431 Lindell Blvd. — about 10 minutes on foot", "One of the largest mosaic collections in the world, covering the walls and domes."),
        ("World Chess Hall of Fame", "4652 Maryland Ave. — about 5 minutes on foot", "Look for the giant king on the sidewalk out front."),
        ("Euclid Avenue and Maryland Plaza", "Steps from the hotel", "Shops, sidewalk cafés and bars for an easy evening stroll."),
      ]),
    ],
    "tips": ["Westbound is here on a Monday, when some kitchens close. Check before you walk over.",
             "Forest Park is beautiful but big. Use a rideshare to reach the museums if you're short on time."],
  },
  {
    "slug": "grand-lake", "name": "Grand Lake", "state": "Oklahoma", "font": "Limelight",
    "title": "Grand Lake: your two nights at Shangri-La Resort",
    "desc": "Two nights at Shangri-La Resort on Grand Lake, Oklahoma: the Anchor Activity Park and its courts, lakeside bars, the spa and where to eat on the resort.",
    "when": [("Westbound", "Days 3–4 (Tuesday and Wednesday) — two nights, three sessions and the team doubles tournament"),
             ("Eastbound", "Days 7–8 (Monday and Tuesday) — two nights, three sessions and the blind doubles tournament")],
    "hotels": [("Shangri-La Resort", "57301 E. Highway 125, Monkey Island, Afton, Oklahoma",
                "A lakefront resort at the tip of Monkey Island on Grand Lake O' the Cherokees.")],
    "intro": "The first of the tour's two resort stays, and the place to unpack properly. Everything is on the property, so there's nowhere you need to be after the morning session except the pool, the lake or the bar.",
    "sections": [
      ("The Anchor Activity Park", [
        ("The courts", "At The Anchor", "Where we play a full tournament, opening rounds to finals: team doubles on the way west, blind doubles on the way east."),
        ("Outdoor courts and lawn games", "At The Anchor", "Pickleball and tennis courts, cornhole, sand volleyball and fire pits."),
        ("Arcade, simulators and bar games", "Inside The Anchor", "Golf simulators, an arcade, ping pong, shuffleboard and darts."),
      ]),
      ("Eat and drink on the resort", [
        ("The Summit Restaurant", "Resort hotel", "The resort's main dining room."),
        ("Doc's Bar & Grill", "By the pool", "Casual food and drinks poolside."),
        ("Eddy's Lakeside Bar", "On the water", "The sunset spot."),
        ("The Galley", "At The Anchor", "Quick food between games."),
        ("Buffalo Bar", "Resort hotel", "A nightcap close to your room."),
      ]),
      ("Unwind", [
        ("The Spa at Shangri-La*", "Resort hotel", "Massages and body treatments. Book early in the day — the whole tour has the same idea."),
        ("Indoor and outdoor pools", "Resort hotel", "The outdoor pool is seasonal; the indoor pool runs year-round."),
        ("Golf*", "On the property", "Championship golf on the lake. Ask the golf shop about tee times on your free afternoon."),
        ("The marina", "On Grand Lake", "Boat and watercraft rentals in season."),
      ]),
    ],
    "tips": ["Some outlets keep seasonal hours. We'll post what's open each night in the group text.",
             "Breakfast is on us here. Your pre-trip notes explain how it works at this resort."],
  },
  {
    "slug": "amarillo", "name": "Amarillo", "state": "Texas", "font": "Rye",
    "title": "Amarillo near The Barfield: where to eat after Cadillac Ranch",
    "desc": "Your Route 66 Pickleball Tour night in Amarillo: steak, patios and live music near The Barfield on Polk Street, plus Route 66's Sixth Street district.",
    "when": [("Westbound", "Day 5 (Thursday) — the road all day, Cadillac Ranch at golden hour"),
             ("Eastbound", "Day 6 (Sunday) — a morning on court in Albuquerque and the Blue Hole, then Cadillac Ranch")],
    "hotels": [("The Barfield, Autograph Collection", "600 S. Polk St., downtown Amarillo",
                "A restored 1920s downtown landmark with a steakhouse and a speakeasy on site.")],
    "intro": "You'll arrive with spray paint on your hands from Cadillac Ranch. Polk Street, downtown's dining strip, starts at the hotel's front door, and on a calm evening its patios are the best seats in the Panhandle.",
    "sections": [
      ("Inside the hotel", [
        ("Toscana", "In the hotel", "A Texas-style Italian steakhouse — the steak the route promised."),
        ("Paramount Recreation Club", "In the hotel", "A Prohibition-style speakeasy bar."),
      ]),
      ("On Polk Street", [
        ("Crush Wine Bar & Grill", "627 S. Polk St. — 2 minutes on foot", "Steaks, small plates and a serious wine list, with a patio."),
        ("Six Car Pub & Brewery", "Polk St. — 2 minutes on foot", "House-brewed beer and a rooftop bar."),
        ("Braceros", "727 S. Polk St. — 4 minutes on foot", "A big, lively Mexican restaurant and bar."),
        ("Nomad Napoletana", "Polk St. — a few minutes on foot", "Wood-fired Neapolitan pizza and one of the street's best patios."),
      ]),
      ("Route 66's Sixth Street", [
        ("GoldenLight Cafe & Cantina", "2906 SW 6th Ave. — about 10 minutes by car", "Open since 1946 — the longest continuously operating restaurant on Route 66, still flipping burgers. The cantina next door has live music on Thursday to Saturday nights."),
        ("Historic Route 66–Sixth Street District", "SW 6th Ave. between Georgia and Western", "A mile of antique shops, murals and old service stations on the original road."),
      ]),
    ],
    "tips": ["Amarillo is windy. If the patio is blowing, the speakeasy is right downstairs.",
             "Hodgetown, the minor-league ballpark, is 7 minutes on foot. Check the schedule for a home game in spring and summer."],
  },
  {
    "slug": "albuquerque", "name": "Albuquerque", "state": "New Mexico", "font": "Vast Shadow",
    "title": "Albuquerque: green chile and Route 66 near Hotel Parq Central",
    "desc": "Your Route 66 Pickleball Tour night in Albuquerque at Hotel Parq Central, a restored 1926 railway hospital on Route 66: New Mexican food, EDo dining and Old Town.",
    "when": [("Westbound", "Day 6 (Friday) — after the morning session"),
             ("Eastbound", "Day 5 (Saturday) — after the Wigwam Motel at Holbrook")],
    "hotels": [("Hotel Parq Central", "806 Central Ave. SE — on Route 66 itself",
                "Built in 1926 as the Santa Fe Railway's hospital, now a boutique hotel with a rooftop bar.")],
    "intro": "Central Avenue out front is Route 66, and you're on the edge of EDo, East Downtown, a neighborhood of brick Victorians and good restaurants. Tonight's one question is the state question: red or green? (Say \"Christmas\" and you get both.)",
    "sections": [
      ("Inside the hotel", [
        ("Apothecary Lounge", "Rooftop", "Cocktails with a view across the city to the Sandia Mountains — go at sunset."),
      ]),
      ("Dinner nearby", [
        ("Artichoke Cafe", "424 Central Ave. SE — about 8 minutes on foot", "Albuquerque's long-running EDo dining room, with a deep wine cellar."),
        ("66 Diner", "Central Ave. — about 10 minutes on foot", "Neon, chrome, green chile cheeseburgers and milkshakes. Route 66 straight up."),
        ("Frontier Restaurant", "Central Ave. across from the university — a short ride", "A beloved, cheap and cheerful New Mexican institution. Get a sweet roll."),
        ("The Grove Cafe & Market", "600 Central Ave. SE — 4 minutes on foot", "Daytime only, but the best coffee and pastry in EDo before the motorcoach leaves."),
      ]),
      ("See and do", [
        ("Old Town Plaza", "About 10 minutes by car", "San Felipe de Neri Church, whose parish dates to the city's founding in 1706, plus adobe shops and galleries around the original plaza."),
        ("Sawmill Market", "Near Old Town", "A food hall in an old lumber warehouse — good when the group can't agree on dinner."),
        ("KiMo Theatre", "Central Ave. downtown — about 15 minutes on foot", "A 1927 Pueblo Deco movie palace on Route 66. Check for a show."),
      ]),
    ],
    "tips": ["Ask the front desk about the hotel's shuttle for short trips around town.",
             "At 5,300 feet the air is dry and drinks hit harder. Keep a water bottle going."],
  },
  {
    "slug": "flagstaff", "name": "Flagstaff", "state": "Arizona", "font": "Knewave",
    "title": "Flagstaff: breweries, Route 66 and dark skies near Little America",
    "desc": "Your Route 66 Pickleball Tour night in Flagstaff at Little America: the hotel's forest grounds, downtown breweries on Route 66 and Lowell Observatory.",
    "when": [("Westbound", "Day 7 (Saturday) — after the morning session"),
             ("Eastbound", "Day 4 (Friday) — Kingman, Seligman, then the climb")],
    "hotels": [("Little America Flagstaff", "2515 E. Butler Ave.",
                "A classic 1950s hotel set in its own 500-acre ponderosa pine forest, about ten minutes east of downtown.")],
    "intro": "At 7,000 feet, Flagstaff is the highest town on Route 66 and our one night off the courts. Downtown is a short ride away: old brick, railroad tracks, a dozen breweries and Route 66 running right through it.",
    "sections": [
      ("At the hotel", [
        ("Silver Pine Restaurant & Bar", "In the hotel", "The easy dinner, with a fire-pit patio under the pines."),
        ("Forest trails", "On the grounds", "Walking paths through the hotel's own pine forest. A good stretch after a day on the motorcoach."),
      ]),
      ("Downtown — about 10 minutes by car", [
        ("Mother Road Brewing", "Downtown", "Named for Route 66. A local favorite with a big patio."),
        ("Historic Brewing", "Downtown", "Good beer and good food under one roof."),
        ("Lumberyard Brewing", "5 S. San Francisco St.", "A brewpub in an old lumberyard by the tracks."),
        ("Diablo Burger", "Heritage Square", "Local beef, a tiny room and a cult following."),
        ("Josephine's", "Downtown", "A cozy, more grown-up dinner in a historic house."),
      ]),
      ("See and do", [
        ("Lowell Observatory", "Mars Hill — about 15 minutes by car", "Where Pluto was discovered in 1930. Flagstaff was the world's first International Dark Sky City; evening programs put you behind the telescopes."),
        ("Historic downtown", "Around Heritage Square", "Route 66 and the railroad run side by side. Look for the 1927 Hotel Monte Vista."),
      ]),
    ],
    "tips": ["It's cold at night, even in summer. Bring a layer.",
             "Rideshares are the easy way between the hotel and downtown. The front desk can call a cab."],
  },
  {
    "slug": "la-quinta", "name": "La Quinta", "state": "California", "font": "Pacifico",
    "title": "La Quinta: your two nights at La Quinta Resort & Club",
    "desc": "Two nights at La Quinta Resort & Club in the Coachella Valley: courts under the lights, more than 40 pools, the spa, the restaurants and Old Town La Quinta.",
    "when": [("Westbound", "Days 8–9 (Sunday and Monday) — two nights, three sessions and the blind doubles tournament"),
             ("Eastbound", "Days 2–3 (Wednesday and Thursday) — two nights, three sessions and the team doubles tournament")],
    "hotels": [("La Quinta Resort & Club", "49499 Eisenhower Dr., La Quinta, California",
                "The desert's first resort, opened in 1926 as a Hollywood hideaway at the foot of the Santa Rosa Mountains."),
               ("Omni Rancho Las Palmas", "Rancho Mirage — April eastbound departure only",
                "The April eastbound tour stays here instead. We'll send that group its own notes.")],
    "intro": "The tour's second resort stay, and the one people talk about afterwards. Casitas among the palms, a pool around every corner and, for the finals, courts under the lights against the mountains.",
    "sections": [
      ("Eat and drink on the resort", [
        ("Morgan's in the Desert", "Resort", "The signature restaurant, dinner only, with live music on weekends. Book this one ahead."),
        ("TWENTY6", "Resort", "Relaxed American bistro and bar."),
        ("Adobe Grill", "Resort", "Mexican food and more than 100 tequilas on a terrace facing the mountains."),
        ("Ernie's", "Resort", "Sports bar and a hearty breakfast."),
      ]),
      ("Unwind", [
        ("The pools", "All over the property", "More than 40 of them. Wander until you find a quiet one."),
        ("Spa La Quinta*", "Resort", "The valley's famous spa. Treatments book up — reserve before you arrive."),
        ("Golf*", "Next to the resort", "The Mountain and Dunes courses start steps from the casitas."),
      ]),
      ("Just off the property", [
        ("Old Town La Quinta", "About a mile — a short ride", "Restaurants, galleries and boutiques around a walkable village square."),
        ("Palm Springs", "About 30 minutes by car", "Mid-century architecture, the Aerial Tramway and Palm Canyon Drive."),
      ]),
    ],
    "tips": ["The desert is hot by midday from spring on. Our sessions are in the morning for a reason — save the pool for the afternoon.",
             "Breakfast is on us here. Your pre-trip notes explain how it works at this resort."],
  },
  {
    "slug": "santa-monica", "name": "Santa Monica", "state": "California", "font": "Baumans",
    "title": "Santa Monica: where to eat, drink and explore near the pier",
    "desc": "Your Route 66 Pickleball Tour nights in Santa Monica at The Georgian and The Eden: the End of the Trail sign, the pier, dinner and the farmers market.",
    "when": [("Westbound", "Day 10 (Tuesday) — End of the Trail, Farewell Happy Hour and your last night (The Georgian)"),
             ("Eastbound", "Day 1 (Tuesday) — arrival, Kickoff Reception 7:00–9:00 pm (The Eden)")],
    "hotels": [("The Georgian", "1415 Ocean Ave. — westbound",
                "A turquoise 1933 Art Deco landmark across from the beach, with a front porch made for sunset."),
               ("The Eden", "1301 Ocean Ave. — eastbound",
                "A 1940 Streamline Moderne beauty on the bluffs, known for decades as the Hotel Shangri-La, with a saltwater pool and a rooftop bar.")],
    "intro": "Both hotels sit a block apart on Ocean Avenue, above the beach and a short walk from the pier where Route 66 ends. Everything here is on foot.",
    "sections": [
      ("Dinner nearby", [
        ("Élephante", "1332 2nd St. — 2 minutes on foot", "Mediterranean food on a rooftop with an ocean view. The scene of the street."),
        ("Water Grill", "1401 Ocean Ave. — 3 minutes on foot", "Very fresh seafood and a raw bar."),
        ("Birdie G's", "Bergamot Station — a short ride", "One of the best restaurants in Los Angeles, a warm and playful take on family-style food."),
      ]),
      ("See and do", [
        ("The End of the Trail sign", "Santa Monica Pier — about 8 minutes on foot", "The finish line. Paddles up."),
        ("Santa Monica Pier", "About 8 minutes on foot", "The Ferris wheel, the carousel and the arcade. Best as the lights come on."),
        ("Palisades Park", "Along Ocean Ave., right outside", "A clifftop park with palm trees and the sunset over the Pacific."),
        ("Third Street Promenade", "1–2 minutes on foot", "Pedestrian shopping street, good for a last-minute gift."),
        ("Main Street and Venice", "20 minutes on foot or a short ride", "Local shops and cafés, then the Venice boardwalk and canals."),
      ]),
      ("Westbound, before you fly home", [
        ("Santa Monica Farmers Market", "Arizona Ave. at 2nd St. — Wednesday morning", "One of the country's great farmers markets, the one L.A. chefs shop at. It runs on your departure morning."),
      ]),
    ],
    "tips": ["LAX is about 30 minutes by car, more at rush hour. Leave plenty of time on Day 11.",
             "Bike rentals line the beach path if you want one more ride along the sand."],
  },
]


# Day-by-day pages. (day, weekday, overnight city slug, headline, what happens, play, along the way)
WESTBOUND = [
  ("Day 1", "Sunday", "chicago", "The BEGIN sign", "Arrive in Chicago, a sidewalk photo at the sign on Adams Street, then the Kickoff Reception at the hotel, 7:00–9:00 pm.", "Arrival day", []),
  ("Day 2", "Monday", "st-louis", "The Mississippi", "Indoor courts on the way out of Chicago, then down the old road across Illinois to the big river by evening.", "Morning session", ["Route 66 Hall of Fame & Museum, Pontiac, Illinois"]),
  ("Days 3–4", "Tuesday–Wednesday", "grand-lake", "Shangri-La Resort", "A Missouri morning on the courts, the Ozarks, then two nights at the lake and the team doubles tournament.", "Three sessions · team doubles tournament", ["Gary's Gay Parita, a restored Sinclair station in Ash Grove, Missouri"]),
  ("Day 5", "Thursday", "amarillo", "Cadillac Ranch", "The road all day across Oklahoma and into Texas, then spray paint at golden hour.", "The road all day", ["The Blue Whale of Catoosa, Oklahoma", "POPS 66 Soda Ranch and its 66-foot neon bottle, Arcadia, Oklahoma"]),
  ("Day 6", "Friday", "albuquerque", "Green chile", "A morning session, then west into New Mexico and a night in a restored 1926 railway hospital.", "Morning session", ["The 1939 neon of the Blue Swallow Motel, Tucumcari, New Mexico"]),
  ("Day 7", "Saturday", "flagstaff", "Ponderosa country", "A morning session, then up to seven thousand feet in the pines.", "Morning session", ["Wigwam Motel, Holbrook, Arizona", "Standin' on the Corner Park, Winslow, Arizona"]),
  ("Days 8–9", "Sunday–Monday", "la-quinta", "Under the lights", "A Flagstaff morning, the old road down through Arizona, then two nights in the desert and the blind doubles tournament, with finals under the lights.", "Three sessions · blind doubles tournament", ["Angel Delgadillo's barbershop in Seligman, Arizona", "Arizona Route 66 Museum, Kingman"]),
  ("Day 10", "Tuesday", "santa-monica", "End of the Trail", "The farewell session, the pier, the Pacific, the group photo — paddles up — then the Farewell Happy Hour.", "Farewell session", []),
  ("Day 11", "Wednesday", None, "Home", "Your last hotel night is included. Fly home from LAX whenever suits you.", "Departure day", []),
]

EASTBOUND = [
  ("Day 1", "Tuesday", "santa-monica", "End of the Trail", "Arrive in Santa Monica, the sign on the pier in the last of the light, then the Kickoff Reception at the hotel, 7:00–9:00 pm.", "Arrival day", []),
  ("Days 2–3", "Wednesday–Thursday", "la-quinta", "Under the lights", "A morning in Los Angeles, then east into the desert for two nights and the team doubles tournament, with finals under the lights.", "Three sessions · team doubles tournament", []),
  ("Day 4", "Friday", "flagstaff", "Ponderosa country", "Kingman's museum and Angel Delgadillo's barbershop in Seligman, then the climb into the pines.", "The road all day", ["Arizona Route 66 Museum, Kingman", "Angel Delgadillo's barbershop, Seligman, Arizona"]),
  ("Day 5", "Saturday", "albuquerque", "Green chile", "A high-country morning, the Wigwam Motel at Holbrook, then a restored 1926 railway hospital.", "Morning session", ["Wigwam Motel, Holbrook, Arizona"]),
  ("Day 6", "Sunday", "amarillo", "Cadillac Ranch", "The Blue Swallow at Tucumcari, then spray paint at golden hour.", "Morning session", ["The 1939 neon of the Blue Swallow Motel, Tucumcari, New Mexico", "Buc-ee's, Amarillo — a very Texas pit stop"]),
  ("Days 7–8", "Monday–Tuesday", "grand-lake", "Shangri-La Resort", "An Amarillo morning, the Blue Whale on the way in, two nights at the lake and the blind doubles tournament.", "Three sessions · blind doubles tournament", ["POPS 66 Soda Ranch, Arcadia, Oklahoma", "The Blue Whale of Catoosa, Oklahoma"]),
  ("Day 9", "Wednesday", "st-louis", "The Mississippi", "A leisurely breakfast by the lake, then the Ozarks and the big river.", "The road all day", ["Gary's Gay Parita, Ash Grove, Missouri"]),
  ("Day 10", "Thursday", "chicago", "The BEGIN sign", "Challenge Day in Springfield, Illinois: one more game against anyone you like. Then up the old road to the sidewalk where it all starts, and the Farewell Happy Hour.", "Challenge Day session", ["Route 66 Hall of Fame & Museum, Pontiac, Illinois"]),
  ("Day 11", "Friday", None, "Home", "Your last hotel night is included. Fly home from O'Hare or Midway whenever suits you.", "Departure day", []),
]

# The questions page: the home-page FAQ plus a few more. (group, [(q, a), ...]) — answers may hold HTML.
FAQ = [
  ("The pickleball", [
    ("What level do I need to be?", "Beginner to 4.0+. There's no rating gate and no minimum. We ask for your DUPR (or your best guess) when you book, but it doesn't set your seed: the directors seed the bracket from watching everyone play at the Day 2 session."),
    ("What level is everyone else?", "The bulk of our guests are in the 3.0 to 4.5 range, and every level is welcome. With a maximum of 32 players on the tour and six dedicated courts, roughly 5 players per court, you'll play with and against all kinds of people. In blind doubles, the directors pair stronger players with newer ones on purpose."),
    ("Do I need to bring a partner?", "No. Come alone and the draw deals you in. Come as a pair and the doubles bracket is yours together, start to finish. Blind doubles mixes everyone up either way."),
    ("Do I have to play every session?", "Never. Play is always optional, and you decide when to sit one out. Every session is a morning session, so afternoons belong to the road either way."),
    ("How many sessions are there, and where?", "Ten, all in the mornings, on courts booked for the tour alone: club sessions along the way, some with local pros, and three sessions at each of the two resorts. See the <a href=\"/itinerary#westbound\">westbound</a> and <a href=\"/itinerary#eastbound\">eastbound</a> day-by-day pages."),
    ("How long will I wait for a court?", "Never more than 15 minutes. We take a maximum of 32 players on each tour and reserve six dedicated courts for every session. That's roughly 5 players per court, which is why we can say no paddle stacking. You'll never share courts with open play, either."),
    ("What about altitude?", "We never schedule play above about 6,000 feet, so Flagstaff is a sightseeing stop, not a court stop. Albuquerque sits at about 5,300 feet, so we keep water and electrolytes on hand there."),
    ("What happens if I'm knocked out of the bracket?", "You keep playing. Rec play carries on at every session, local pros run clinics at select club stops, and nobody's tour ends in elimination."),
  ]),
  ("Who's coming", [
    ("Who comes on these tours?", "Adults who love playing pickleball and have 11 free days. Of course, a lot of retirees fit that description, so you'll see older adults, 55+, more often than other groups. But we consider pickleball the best social sport, and it's also age and gender neutral. Everyone always has fun playing pickleball!"),
    ("Is this a good trip for couples?", "It's one of the best. Come as a pair and the doubles bracket is yours together. The afternoons on the coach, most evenings and the two resort stays are time for the two of you. If only one of you plays, there are a few non-playing companion seats on each departure."),
    ("How big is the group?", "A maximum of 32 players per departure, plus just a few non-playing companions and two tour directors."),
    ("Can a non-player come along?", "Yes. There are just a few non-playing companion seats on each departure. Companions ride, stay, eat and celebrate with the group; they just skip the draw."),
    ("Is there a minimum age?", "Every guest must be 21 or older."),
    ("I'm traveling solo. Will you match me with a roommate?", "Not a match, but we can introduce you. A solo traveler has a private room and pays the single supplement, unless they choose to share. If you ask, we can introduce you to other solo travelers on your departure who have also asked. We don't screen or vouch for anyone, and whether you share a room, and with whom, is your own choice. The details are in section 5.2 of our <a href=\"https://pickle.tours/booking-terms#s5-2\">booking terms</a>."),
  ]),
  ("What's included", [
    ("What does the price include?", "The motorcoach, ten nights of hotels, all ten pickleball sessions, three tournaments, breakfast and lunch every day, the Kickoff Reception and the Farewell Happy Hour."),
    ("Are dinners included?", "No, and that's on purpose. Every other evening you're loose in some of the best roadfood country in America. Each overnight has a guide to the neighborhood around the hotel — start with <a href=\"/cities/chicago\">Chicago</a>."),
    ("What are the hotels like?", "Every night is in a hotel with a story: an 1893 athletic club in Chicago, a lakeside resort on Grand Lake in Oklahoma, a restored 1926 railway hospital in Albuquerque, the desert's first resort at La Quinta Resort & Club, and Art Deco on the ocean in Santa Monica."),
    ("What's the motorcoach like?", "A full-size luxury motorcoach with a restroom on board and room to spread out."),
  ]),
  ("Booking and payment", [
    ("How does the deposit work?", "A deposit holds your seat, and you'll see the amount when you pick your departure. The full cancellation schedule is in our <a href=\"https://pickle.tours/booking-terms\">booking terms</a>."),
    ("When is the balance due?", "75 days before departure. Inside 60 days, payments are non-refundable."),
    ("What if I can't go?", "You can hand your seat to someone else up to 45 days before departure. Full details are in our <a href=\"https://pickle.tours/booking-terms\">booking terms</a>."),
    ("Should I buy travel insurance?", "We recommend it, though it isn't required. A policy that covers trip cancellation and medical care away from home is the one to look for."),
  ]),
  ("Getting there and home", [
    ("Where does the tour start and finish?", "It's a one-way tour. Westbound starts in Chicago and finishes in Santa Monica; eastbound runs the other way. Fly into one end and home from the other."),
    ("Which airports should I use?", "Chicago O'Hare or Midway at the Chicago end, and LAX at the Santa Monica end."),
    ("When should I arrive?", "Day 1 is arrival day, with the Kickoff Reception at the hotel from 7:00 to 9:00 pm. Plan to land that afternoon. The motorcoach leaves on the morning of Day 2."),
    ("When can I fly home?", "The Farewell Happy Hour is on the last evening, and your final hotel night is included, so book your flight home for Day 11. Want a few extra days at either end? Tell us and we'll help you add nights."),
    ("How much luggage can I bring?", "A normal suitcase plus your paddle bag. The motorcoach has full-size luggage bays, and baggage handling at every hotel is covered."),
  ]),
]


# "From the blog" box on the city guides (SEO pass, 9 Dec 2026). Only posts already live on pickle.tours/blog.
# City-specific posts first, then the general ones, two per page at most. Updated in the weekly blog loop.
BLOG = "https://pickle.tours/blog/"
BLOG_POSTS = {
    "hotels": ("Nice hotels vs. great hotels: why every night of our tour has a story", BLOG + "nice-hotels-vs-great-hotels"),
    "breakfast": ("A big day starts with a civilized breakfast", BLOG + "a-big-day-starts-with-a-civilized-breakfast"),
    "social": ("The social pull of pickleball", BLOG + "the-social-pull-of-pickleball"),
}
BLOG_LINKS = {
    "st-louis": ["hotels"], "albuquerque": ["hotels"], "amarillo": ["hotels"],
    "la-quinta": ["hotels"], "santa-monica": ["hotels"],
}
BLOG_GENERAL = ["breakfast", "social"]


# SEO pass (Mike approved titles, descriptions and the Chicago pattern, 9 Dec 2026).
# Per city: Google title, description, new opening line, a "Route 66 here" section (picks moved out of other
# sections are listed in "drop"), a pickleball note, and three questions rendered with FAQ markup.
SEO = {
  "chicago": {
    "title": "Route 66 in Chicago: The BEGIN Sign & Where to Stay",
    "desc": "Route 66 starts on Adams Street in Chicago. Where the tour stays, the BEGIN sign three minutes away, and where to eat near Millennium Park.",
    "intro": "Route 66 starts here, three minutes' walk from your hotel. The Chicago Athletic Association faces Millennium Park across Michigan Avenue, with Cloud Gate right outside your front door and the Art Institute next door to it. Everything below is walkable, and the hotel itself could fill your whole evening.",
    "route66": [
      ("The BEGIN sign", "Adams St. at Michigan Ave. — 3 minutes on foot", "Where the whole road starts. We take the group photo here together."),
      ("The END sign", "Jackson Blvd. at Michigan Ave. — 4 minutes on foot", "The old road ends one block south, because the two directions ran on one-way streets. Eastbound guests finish the tour here."),
      ("Lou Mitchell's", "565 W. Jackson Blvd. — about 20 minutes on foot", "The diner calls itself the first stop on Route 66 and has served breakfast since 1923. Worth a morning if you fly in early."),
    ],
    "drop": ["The Route 66 BEGIN sign"],
    "pickleball": "There are no courts in Chicago itself. Westbound, the first session is on indoor courts on the way out of town the next morning: an easy, social session where everyone plays everyone, and where the tour directors watch and set the brackets. Eastbound, Chicago is the finish line: the Farewell Happy Hour, the awards and one last night in the city.",
    "faq": [
      ("Where does Route 66 start in Chicago?", "At Adams Street and Michigan Avenue, across from the Art Institute, where the BEGIN sign stands. The old road's end point is one block south on Jackson Boulevard."),
      ("Does the Route 66 Pickleball Tour start in Chicago?", "Westbound departures start in Chicago with the Kickoff Reception at the Chicago Athletic Association. Eastbound departures finish here with the Farewell Happy Hour."),
      ("Which airport should I fly into?", "O'Hare or Midway. Both connect to the Loop by the L train, though a cab or rideshare is easier with luggage."),
    ],
  },
  "st-louis": {
    "title": "St. Louis on Route 66: Central West End & Chase Park Plaza",
    "desc": "Our St. Louis night on Route 66: the Chase Park Plaza in the Central West End, with dinner, drinks and Forest Park a short stroll away.",
    "intro": "Route 66 crossed the Mississippi at St. Louis, and our night here is in the Central West End, the city's most walkable dining district. It's also our home neighborhood: Mike and Trina live a few blocks away, and Forest Park, one of the largest city parks in the country, is across the street.",
    "route66": [
      ("Ted Drewes Frozen Custard", "6726 Chippewa St. — about 15 minutes by car", "A Route 66 institution since 1941. Order a concrete, so thick they hand it to you upside down."),
    ],
    "drop_section": "A Route 66 detour",
    "pickleball": "Westbound plays a morning session in the St. Louis area on Day 3, before the road through the Ozarks. Eastbound, the next morning's session is Challenge Day in Springfield, Illinois, on the way to Chicago: one more game against anyone you like.",
    "faq": [
      ("Where does the Route 66 Pickleball Tour stay in St. Louis?", "The Royal Sonesta Chase Park Plaza, a 1920s landmark on Kingshighway in the Central West End, across the street from Forest Park."),
      ("Is the Central West End walkable at night?", "Yes. It's the city's most walkable dining neighborhood, and the restaurants on this page are all a few minutes on foot from the hotel."),
      ("Did Route 66 go through St. Louis?", "Yes. Route 66 crossed the Mississippi into St. Louis and ran through the city on its way southwest. Ted Drewes on Chippewa Street sits on one of its old alignments."),
    ],
  },
  "grand-lake": {
    "title": "Shangri-La Resort, Grand Lake: Pickleball Near Route 66",
    "desc": "Two nights at Shangri-La Resort on Grand Lake, Oklahoma, just off Route 66: dedicated pickleball courts, lakeside bars, the spa and dinner.",
    "intro": "Shangri-La Resort sits on Grand Lake in northeast Oklahoma, a short drive off Route 66. It's the first of the tour's two resort stays and the place to unpack properly. Everything is on the property, so there's nowhere you need to be after the morning session except the pool, the lake or the bar.",
    "route66": [
      ("The Blue Whale of Catoosa", "Catoosa, Oklahoma — on the drive", "A smiling 80-foot whale built in the early 1970s, and one of the road's most photographed stops."),
      ("Gary's Gay Parita", "Ash Grove, Missouri — on the drive", "A restored 1930s Sinclair station on the Missouri stretch of the old road."),
    ],
    "pickleball": "Three sessions over two nights on the resort's own courts, including a complete tournament in one day: opening rounds in the morning, finals in the evening with the whole tour courtside. Westbound, it's team doubles. Eastbound, it's blind doubles.",
    "faq": [
      ("Is Shangri-La Resort on Route 66?", "Just off it. The resort is on Monkey Island on Grand Lake, near Afton, Oklahoma, a short drive from the old road."),
      ("Does Shangri-La Resort have pickleball courts?", "Yes. The resort's Anchor Activity Park has dedicated courts, and the tour plays three sessions there on each departure."),
      ("How long does the tour stay at Grand Lake?", "Two nights in each direction: westbound Days 3–4 and eastbound Days 7–8."),
    ],
  },
  "amarillo": {
    "title": "Amarillo on Route 66: Cadillac Ranch, The Barfield & Dinner",
    "desc": "Cadillac Ranch at golden hour, dinner together at The Big Texan, then our Amarillo night at The Barfield on Polk Street, with patios and a speakeasy.",
    "intro": "Amarillo is Cadillac Ranch and Route 66's Sixth Street, and you'll arrive with spray paint on your hands. Dinner tonight is together at The Big Texan, the steakhouse the old road made famous. Back at the hotel, Polk Street, downtown's dining strip, starts at the front door, and on a calm evening its patios are the best seats in the Panhandle for a nightcap.",
    "route66": [
      ("Cadillac Ranch", "West of town on I-40 — on the drive", "Ten Cadillacs nose-down in a wheat field since 1974. Bring nothing; we'll hand you the spray paint."),
      ("The Big Texan Steak Ranch", "7701 I-40 East — across town from the hotel", "Our group dinner in Amarillo (dinner's on you, like every dinner on the tour). Home of the 72-ounce steak challenge since it opened on Route 66 in 1960."),
    ],
    "route66_from": "Route 66's Sixth Street",
    "pickleball": "Westbound plays a morning session in Amarillo on Day 6, before the road to New Mexico. Eastbound doesn't play here: the next day is the long road day to Grand Lake, with open courts waiting at Shangri-La Resort that evening.",
    "faq": [
      ("Where is Cadillac Ranch?", "On the west side of Amarillo along I-40. The tour stops there on the drive into town, and spray-painting the cars is encouraged."),
      ("Where does the Route 66 Pickleball Tour stay in Amarillo?", "The Barfield, a restored 1920s downtown tower on Polk Street with a steakhouse and a speakeasy inside."),
      ("Is Route 66 in Amarillo?", "Yes. The old road ran through town along Sixth Street, now the Route 66–Sixth Street Historic District, about 10 minutes from the hotel by car."),
    ],
  },
  "albuquerque": {
    "title": "Albuquerque on Route 66: Central Avenue & Hotel Parq Central",
    "desc": "Route 66 runs right through Albuquerque on Central Avenue. Our night at Hotel Parq Central, plus green chile, EDo dining and Old Town.",
    "intro": "In Albuquerque, Route 66 is Central Avenue, and it runs right past the hotel's front door. You're on the edge of EDo, East Downtown, a neighborhood of brick Victorians and good restaurants. Tonight's one question is the state question: red or green? (Say \"Christmas\" and you get both.)",
    "route66": [
      ("Central Avenue", "Out the front door", "The city's stretch of Route 66, still lined with old motor-court neon in places."),
      ("Nob Hill", "Central Ave. east of the university — about 5 minutes by car", "Shops, bars and restored neon along the 66 strip, best after dark."),
    ],
    "pickleball": "Both directions play a morning session in Albuquerque, on dedicated courts at a private pickleball club. At about 5,300 feet we keep water and electrolytes on hand.",
    "faq": [
      ("Is Hotel Parq Central on Route 66?", "Yes. It's at 806 Central Avenue SE, and Central Avenue is Albuquerque's stretch of Route 66."),
      ("What is Hotel Parq Central?", "A 1926 railway hospital restored as a boutique hotel, with a rooftop bar, the Apothecary Lounge, looking toward the Sandia Mountains."),
      ("Does the altitude in Albuquerque affect pickleball?", "A little. The city sits at about 5,300 feet, so we keep the pace easy and water and electrolytes on hand."),
    ],
  },
  "flagstaff": {
    "title": "Flagstaff on Route 66: Downtown, Breweries & Little America",
    "desc": "Flagstaff on Route 66: our night at Little America, downtown breweries along the old road, and Lowell Observatory's dark skies.",
    "intro": "Route 66 runs right through downtown Flagstaff, beside the railroad tracks. At 7,000 feet it's the highest town on the old road and our one night off the courts. Downtown is a short ride away: old brick, a dozen breweries and the Mother Road in the middle of it all.",
    "route66": [
      ("Route 66 downtown", "Along the railroad tracks — about 10 minutes by car", "The old road runs right through the historic district, between the brick storefronts and the trains."),
      ("The Flagstaff Visitor Center", "1 E. Route 66, in the old train depot", "In the 1926 Santa Fe depot, right on Route 66, with maps and Route 66 history."),
    ],
    "pickleball": "None, on purpose. We never schedule play above about 6,000 feet, so Flagstaff is a sightseeing stop: the pines, the breweries and the stars.",
    "faq": [
      ("Does the Route 66 Pickleball Tour play pickleball in Flagstaff?", "No. At 7,000 feet it's too high for us to schedule play, so Flagstaff is our one night off the courts."),
      ("Where does the tour stay in Flagstaff?", "Little America Flagstaff, a hotel on its own forested grounds a short drive from downtown."),
      ("Is Flagstaff on Route 66?", "Yes. The old road runs through downtown Flagstaff alongside the railroad, and the visitor center is in the 1926 train depot right on it."),
    ],
  },
  "la-quinta": {
    "title": "La Quinta Resort & Club: Pickleball in the Coachella Valley",
    "desc": "Two nights at La Quinta Resort & Club: pickleball under the lights, more than 40 pools, the spa and Old Town La Quinta in the Coachella Valley.",
    "intro": "La Quinta Resort & Club, in the Coachella Valley near Palm Springs, is the tour's second resort stay and the one people talk about afterwards. Casitas among the palms, a pool around every corner and, for the finals, pickleball under the lights against the mountains.",
    "route66": [
      ("Arizona Route 66 Museum", "Kingman, Arizona — on the drive", "The old road's history in Arizona, in Kingman's 1907 powerhouse."),
      ("Angel Delgadillo's barbershop", "Seligman, Arizona — on the drive", "The barber who started the movement to save Route 66, and the gift shop that keeps the story going."),
    ],
    "route66_head": "Route 66 on the way",
    "pickleball": "Three sessions over two nights on the resort's courts, including a complete tournament in one day: opening rounds in the cool of the morning, finals under the lights in the evening with the whole tour courtside. Westbound, it's blind doubles. Eastbound, it's team doubles.",
    "faq": [
      ("Does La Quinta Resort & Club have pickleball courts?", "Yes, including lit courts. The tour plays three sessions there on each departure, and the tournament finals are played under the lights in both directions."),
      ("Is La Quinta on Route 66?", "No. It's in the Coachella Valley, south of the old road, and it's one of the tour's two resort stays. The Route 66 towns of Kingman and Seligman are on the drive."),
      ("How long does the tour stay at La Quinta Resort & Club?", "Two nights in each direction: westbound Days 8–9 and eastbound Days 2–3. The April eastbound departure stays at Omni Rancho Las Palmas nearby."),
    ],
  },
  "santa-monica": {
    "title": "Santa Monica: Route 66's End of the Trail & Where to Stay",
    "desc": "Route 66 ends at the Santa Monica Pier. Our nights at The Georgian and The Eden, the End of the Trail sign, and where to eat by the beach.",
    "intro": "Route 66 ends at the Santa Monica Pier, a short walk from both hotels. The Georgian and The Eden sit a block apart on Ocean Avenue, above the beach. Everything here is on foot.",
    "route66": [
      ("The End of the Trail sign", "On the Santa Monica Pier — a short walk", "Route 66's sign at the edge of the Pacific, and the tour's bookend photo."),
      ("Lincoln Blvd. at Olympic Blvd.", "About 15 minutes on foot", "Where the highway officially ended from 1936. Nothing to see but the corner itself, which is the point."),
    ],
    "drop": ["The End of the Trail sign"],
    "pickleball": "Westbound, the last session is the farewell session before the drive to the coast. Eastbound, the first session is the next morning in Los Angeles on the way to the desert, where the tour directors watch everyone play and set the brackets.",
    "faq": [
      ("Where does Route 66 end?", "At the Santa Monica Pier, where the End of the Trail sign stands. The highway's official end, from 1936, was a few blocks inland at Lincoln and Olympic Boulevards."),
      ("Where does the Route 66 Pickleball Tour stay in Santa Monica?", "Westbound guests spend their last night at The Georgian; eastbound guests start at The Eden. Both are on Ocean Avenue, a short walk from the pier."),
      ("Which airport should I use?", "LAX, about 30 minutes away by car and more at rush hour."),
    ],
  },
}
