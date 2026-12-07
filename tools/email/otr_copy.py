"""On the Road email copy, as live in MailerLite (automation "12 Days of the Route 66 Pickleball Tour").

Emails 01-07 and 12 were copied from the live MailerLite emails on 7 Dec 2026; 09-11 from the
Google Doc "Email Campaign · Guest · On the Road (11 days)" with the unapproved 4 Dec drafts and
the road-time placeholders left out, which is the same rule the live emails follow.

Each section: (direction, heading after "Day N ·", city slug for photo + guide, photo kind, paragraphs).
photo kind: "hero" = the city page's top photo, "hotel" = the city page's hotel photo, or an asset name.
"""

EMAILS = [
    {
        "step": 0, "day": None, "title": "The whole tour in one email",
        "intro": [
            "Welcome to On the Road: 11 Days on the Route 66 Pickleball Tour. Starting tomorrow, we'll take you through the Route 66 Pickleball Tour one day at a time: eleven mornings, westbound and eastbound side by side. But before we hit the road, here's the whole tour in one email.",
        ],
        "overview": {
            "heading": "7 days on the road. 4 days in paradise.",
            "lede": "Eleven days between Chicago and Santa Monica, in whichever direction you choose. Seven of them follow the Mother Road. Four are spent at two resorts, one on a lake and one in the desert, where the motorcoach stays parked and the afternoons are yours.",
            "items": [
                ("Iconic luxury hotels, every night.", "You stay at landmark hotels from the flagship brands, from the Chicago Athletic Association on Michigan Avenue to an Art Deco classic facing the Pacific.", "comfort-hotel"),
                ("A state-of-the-art motorcoach.", "Room to stretch out, wifi and charging at every seat, onboard lavatory and your bags handled from hotel to hotel. Leave them outside your door in the morning and they're waiting in your room that night (you won't need to carry a suitcase for eleven days).", "comfort-coach"),
                ("Stops chosen with care.", "Every stop is one we picked on purpose: the roadside icons worth the photo, like Cadillac Ranch, the Blue Whale of Catoosa and the Blue Hole, and the coffee and restrooms worth pulling over for (we take both seriously).", "blue-hole"),
                ("Breakfast and lunch, every day.", "Breakfast at your hotel and lunch on the road are included every single day.", "comfort-table"),
                ("Evenings on your own.", "Dinner is yours, in cities that make that a pleasure: Chicago, St. Louis's Central West End, Albuquerque's Old Town and Nob Hill, and Santa Monica by the beach. Go with your tourmates or slip away for a quiet table for two.", None),
                ("A road trip that never feels like a grind.", "The motorcoach never leaves before 8:30, the long drives are broken up, and there's nothing for you to plan, book or carry. We'll show you each day's total drive time, which is always split up into 2-3 hours stretches between comfort stops.", None),
            ],
            "after": "And yes, there's pickleball: courts most mornings, three tournaments, any level welcome, no partner needed. More on that tomorrow.",
        },
        "sections": [],
        "outro": [],
        "tomorrow": "Day 1, and the welcome reception in Chicago and Santa Monica.",
    },
    {
        "step": 1, "day": 1, "title": "The Reception",
        "intro": [
            "Welcome to On the Road. For the next eleven mornings we'll take you through the Route 66 Pickleball Tour one day at a time, in both directions at once: westbound from Chicago to the Pacific, and eastbound from Santa Monica back to where the Mother Road begins.",
            "Let's begin where every tour begins: with nothing to do but arrive.",
        ],
        "sections": [
            ("Westbound", "Chicago", "chicago", "hero", 0, [
                "Fly in whenever suits you. Your room is waiting at the Chicago Athletic Association, a landmark clubhouse on Michigan Avenue with the Cloud Gate (aka \"The Bean\") right outside your front door. Check in, relax, and enjoy dinner in a foodie's paradise. At seven, you and your tourmates will enjoy light appetizers and a few adult beverages at a welcome reception thrown just for you featuring icebreakers, games, and maybe a special guest or two.",
                "Here you'll also receive your tour kit featuring a custom sling pickleball bag, towel, water bottle, and other gifts you'll find useful for the journey.",
            ]),
            ("Eastbound", "Santa Monica", "santa-monica", "hero", 1, [
                "Your tour begins by the ocean, at The Eden*. Check in at your leisure and take the afternoon for the beach, the pier or a long lunch. In the early evening the group gathers on the rooftop for your own welcome reception and the first toast of eleven days, with the Pacific behind you and two thousand miles of America ahead. (Don't worry, you get that tour kit here too).",
            ]),
        ],
        "outro": [
            "And just before your head hits the pillow you'll receive tomorrow morning's itinerary via text - A group photo at the Route 66 terminus sign and the first morning on court.",
        ],
        "tomorrow": None,
    },
    {
        "step": 2, "day": 2, "title": "The first morning on court",
        "intro": [
            "Day 2 is when the tour finds its rhythm. Breakfast is yours, ordered however you like it on your included room credit. This morning's text message reminds you to leave your bags outside your door and forget about them (you won't see them again until they're waiting in tonight's room). And the motorcoach never leaves before 8:30, so there's no alarm-clock panic.",
            "On this first of our club visits you'll notice the pattern that will become familiar: small-group instruction from a pro coach while organized play rotates in the background. Here you'll get plenty of organized play time along with personalized coaching and tips for leveling up your doubles game in advance of our first doubles tournament.",
        ],
        "sections": [
            ("Westbound", "Chicago to St. Louis", "st-louis", "hero", 0, [
                "A short drive brings you and your tourmates to a state-of-the-art indoor club outside Chicago, where a gourmet box lunch awaits for you to enjoy on the motorcoach as it heads south through Illinois to Pontiac, a Route 66 mural town that will make you glad your camera phone doesn't require film. Then on to St. Louis and the historic 1920s Chase Park Plaza in the fashionable Central West End. Dinner is yours, in the city's best neighborhood for a stroll and a great meal.",
            ]),
            ("Eastbound", "Los Angeles to the desert", "la-quinta", "hero", 0, [
                "Your first session is at an indoor club in Los Angeles and lunch is waiting the moment you step off court. Then it's east, out of the city and down into the Coachella Valley, where the Cabazon Dinosaurs beckon against the backdrop of palms and mountains before we pull into the old Hollywood retreat of the 1920s La Quinta Resort & Club, where we will relax in poolside desert casitas for two nights. A casual evening pickleball session for pre-tournament practice.",
            ]),
        ],
        "outro": [],
        "tomorrow": "Preparing for the doubles tournament.",
    },
    {
        "step": 3, "day": 3, "title": "The first resort",
        "intro": ["Somewhere around Day 3, you'll notice you've stopped checking the time."],
        "sections": [
            ("Westbound", "St. Louis to Grand Lake, Oklahoma", "grand-lake", "hero", 0, [
                "Start with a morning session at one of the country's largest pickleball clubs outside St. Louis, where organized play happens in tandem with the opening rounds of our singles tournament for those who choose to partake. Box lunches are delivered from a popular local mainstay then the motorcoach heads southwest through the Ozarks, stopping at a couple of Route 66's many roadside gems before making our way into Oklahoma. By late afternoon you're at Shangri-La Resort on the shores of Grand Lake, your home for the next two nights. Go ahead and unpack properly for the first time.",
            ]),
            ("Eastbound", "La Quinta", "la-quinta", "hotel", 0, [
                "No motorcoach, no luggage, and the morning starts with the opening round of our doubles tournament. Played on the resort's own courts in the cool of the desert morning. The afternoon is all yours: a lazy day by the pool, world-renowned golf, the spa, a nap in the shade, or absolutely nothing. That's the whole point.",
            ]),
        ],
        "outro": [],
        "tomorrow": "a lake day in Oklahoma, and the climb to the pines in Arizona.",
    },
    {
        "step": 4, "day": 4, "title": "The Doubles Tournament",
        "intro": [],
        "sections": [
            ("Westbound", "Shangri-La", "grand-lake", "hotel", 0, [
                "Nowhere to be, nothing to pack, and no schedule before breakfast. The opening round of our doubles tournament is played this morning on the resort's courts, and by lunch you'll know who the shot-makers are, and who tells the best stories between points. The afternoon belongs to the lake, or the spa, or golf or the game room. Then the doubles finals at golden hour and more organized play for those who stopped thinking about the bracket hours ago.",
            ]),
            ("Eastbound", "La Quinta to Flagstaff", "flagstaff", "hero", 0, [
                "Say goodbye to the palms after breakfast. We'll traverse the desert and cross into Arizona alongside the scenic Lake Havasu - stopping for lunch at an English pub overlooking London Bridge - predecessor to the current London Bridge that was shipped to the US and painstakingly reconstructed as an American landmark spanning a narrow stretch of this large manmade lake. Then on to Kingman, home to our favorite Route 66 museum. Back on the road and by late afternoon the air is cooler and smells of ponderosa pine, and you're checking in at Little America in Flagstaff, a hotel set in its own private forest.",
            ]),
        ],
        "outro": [],
        "tomorrow": "Oklahoma's best-known roadside giants, and the high desert of New Mexico.",
    },
    {
        "step": 5, "day": 5, "title": "The open road",
        "intro": ["Today is the day people picture when they hear \"Route 66.\""],
        "sections": [
            ("Westbound", "Grand Lake to Amarillo", "amarillo", "hero", 0, [
                "After a slow breakfast by the lake, the motorcoach rolls west. First stop: the Blue Whale of Catoosa, still grinning at the edge of its tiny pond after fifty years. Lunch at Pop's Soda Ranch, then it's the long, wide-open run across Oklahoma into the Texas Panhandle. The light turns gold just as you reach Cadillac Ranch, spray can in hand (we'll provide - go ahead and leave your mark; everyone does). Quick hotel checkin before an optional group dinner at the iconic Big Texan (free 72oz steak anyone? There are some conditions). Meanwhile your bags are already on their way to your room at The Barfield in Amarillo.",
            ]),
            ("Eastbound", "Flagstaff to Albuquerque", "albuquerque", "hero", 0, [
                "Today is for sightseeing, not playing. We save the courts for lower altitudes, so you'll never be asked to play where the air is thin. Instead, the motorcoach crosses the high desert of northern Arizona into New Mexico, all red rock and enormous sky, stopping for lunch at the historic El Rancho - legendary haunt of Hollywood celebrities and film crews filming westerns nearby. By evening you're in Albuquerque at the fabulous boutique Hotel Parq Central, with dinner in Old Town or Nob Hill ahead of you, and perhaps a nightcap at the rooftop bar enjoying  the Albuquerque city scape.",
            ]),
        ],
        "outro": [],
        "tomorrow": "crossing the Panhandle in both directions, and a swim in the Blue Hole.",
    },
    {
        "step": 6, "day": 6, "title": "The Blue Hole",
        "intro": [],
        "sections": [
            ("Westbound", "Amarillo to Albuquerque", "albuquerque", "blue-hole", 0, [
                "A morning session in Amarillo, then west across the last of the Texas plains. In Santa Rosa you'll stop at the Blue Hole, a spring-fed pool so clear and so blue it looks photoshopped. Dip a toe or jump right in to the cool 61-degrees-year-round water for a little refreshment and recovery. Somewhere past it the clocks go back an hour, so you arrive in Albuquerque with a little bonus evening. Hotel Parq Central is home tonight, and dinner is yours to choose.",
            ]),
            ("Eastbound", "Albuquerque to Amarillo", "amarillo", "hotel", 0, [
                "Albuquerque's courts sit about a mile above sea level, so we keep today's session to a gentle ninety minutes and let the altitude do the rest. Then it's east, past the Blue Hole in Santa Rosa and across the state line to Cadillac Ranch as the light turns gold. Tonight you're at The Barfield in Amarillo.",
            ]),
        ],
        "outro": [
            "By now, the morning text from your tour directors feels like a note from an old friend: where to be, when, and what's for lunch. You never have to wonder what's next.",
        ],
        "tomorrow": "a night in the pines, and a return to the lake.",
    },
    {
        "step": 7, "day": 7, "title": "Into the pines, back to the lake",
        "intro": ["Seven days in, the motorcoach has become your living room. Same seat, same neighbors, and conversations that pick up right where they left off yesterday."],
        "sections": [
            ("Westbound", "Albuquerque to Flagstaff", "flagstaff", "hotel", 0, [
                "Albuquerque's courts sit about a mile above sea level, so this morning's session is a gentle ninety minutes and the altitude does the rest. Then it's west across the high desert into the red rock country of New Mexico and Arizona, all enormous sky, with lunch at the historic El Rancho in Gallup, legendary haunt of the Hollywood stars who filmed westerns nearby. By late afternoon the air is cooler and smells of ponderosa pine, and you're checking in at Little America in Flagstaff, a hotel set in its own private forest.",
            ]),
            ("Eastbound", "Amarillo to Grand Lake, Oklahoma", "grand-lake", "hotel", 0, [
                "After breakfast the motorcoach rolls east on the long, wide-open run back across the Texas Panhandle into Oklahoma. Lunch is at Pop's Soda Ranch, then a stop to say hello to the Blue Whale of Catoosa, still grinning at the edge of its tiny pond after fifty years. By late afternoon you're at Shangri-La Resort on the shores of Grand Lake, your second resort and home for the next two nights. Go ahead and unpack properly (the motorcoach won't need you again until Day 9).",
            ]),
        ],
        "outro": [],
        "tomorrow": "down from the pines to the desert, or a golden-hour final by the lake.",
    },
    {
        "step": 8, "day": 8, "title": "Golden hour",
        "intro": [],
        "sections": [
            ("Westbound", "Flagstaff to La Quinta", "la-quinta", "hero", 0, [
                "Today is for sightseeing, not playing. Say goodbye to the pines after breakfast and head down out of the high country to Kingman, home to our favorite Route 66 museum. Lunch is at an English pub overlooking the London Bridge at Lake Havasu, the predecessor to today's London Bridge that was shipped to the US and painstakingly reconstructed as an American landmark across a narrow stretch of this large manmade lake. Then across the desert into California, until the palms and mountains of the Coachella Valley appear and we pull into the old Hollywood retreat of La Quinta Resort & Club. Your poolside casita is home for the next two nights (a swim before dinner is strongly encouraged).",
            ]),
            ("Eastbound", "Shangri-La", "grand-lake", "hero", 0, [
                "Nowhere to be, nothing to pack, and no schedule before breakfast. The morning has rounds for anyone still in the bracket, and organized play for everyone else (that's usually where the most laughing happens). The afternoon belongs to the lake, or the spa, or golf, or the game room. Then, as the light turns gold over the water, the final is played on one court with the whole tour watching. Win or watch, it's the moment everyone talks about on the way home.",
            ]),
        ],
        "outro": [],
        "tomorrow": "a desert final, or the Ozarks on the way to St. Louis.",
    },
    {
        "step": 9, "day": 9, "title": "Champions",
        "intro": [],
        "sections": [
            ("Westbound", "La Quinta", "la-quinta", "hotel", 0, [
                "No motorcoach, no luggage, and the morning starts on the resort's own courts in the cool of the desert: rounds for anyone still in the bracket, organized play for everyone else. The afternoon is all yours: a lazy day by the pool, world-renowned golf, the spa, a nap in the shade, or absolutely nothing. Then, when the mountains start to glow, the whole tour gathers around one court for the final. The tourmates who were strangers in Chicago eight days ago are now cheering each other on by name.",
            ]),
            ("Eastbound", "Grand Lake to St. Louis", "st-louis", "hero", 0, [
                "Start with an optional Challenge Day session on the resort courts, your last chance to settle a friendly rivalry. Then the motorcoach heads northeast through the Ozarks, stopping at a couple of Route 66's many roadside gems before crossing Missouri. By evening you're at the historic 1920s Chase Park Plaza in the fashionable Central West End. Dinner is yours, in the city's best neighborhood for a stroll and a great meal (and that welcome almost-home feeling).",
            ]),
        ],
        "outro": [],
        "tomorrow": "the last day on the road, and the farewell.",
    },
    {
        "step": 10, "day": 10, "title": "The farewell",
        "intro": [],
        "sections": [
            ("Westbound", "La Quinta to Santa Monica", "santa-monica", "hotel", 0, [
                "Say goodbye to the palms after breakfast. The Cabazon Dinosaurs wave you out of the desert, and the motorcoach heads west into Los Angeles for your farewell session at an indoor club, with lunch waiting the moment you step off court. Then on to the coast and The Georgian, an Art Deco landmark facing the Pacific. Stroll down to the pier, where Route 66 runs out of road at the End of the Trail sign. That evening, you and your tourmates gather for the Farewell Happy Hour: awards for the champions, the most improved and a few superlatives nobody saw coming.",
            ]),
            ("Eastbound", "St. Louis to Chicago", "chicago", "hotel", 0, [
                "One last morning on court in St. Louis, then north through Illinois on the old road to Pontiac, the Route 66 mural town that will make you glad your camera phone doesn't require film. Lunch is included, and by late afternoon you're back on Michigan Avenue, where the Mother Road begins, checking in at the Chicago Athletic Association with Cloud Gate (aka \"The Bean\") right outside the front door. The Farewell Happy Hour brings the same toasts and awards, and the same happy surprise at how much can happen in ten days.",
            ]),
        ],
        "outro": ["On both coasts, this is the night phone numbers get swapped."],
        "tomorrow": "the trip home, and one last note from us.",
    },
    {
        "step": 11, "day": 11, "title": "The way home",
        "intro": [],
        "sections": [
            ("Both directions", None, None, "pair", 0, [
                "The last morning is easy. Breakfast is on us one final time, ordered however you like it, and checkout isn't until 11. Your bags come down for you, and rideshares are easy to find at both ends for the trip to the airport. On the flight home you'll scroll through your photos, starting with the BEGIN sign or the end of the trail, and wonder how eleven days could feel this full and this relaxed at the same time.",
            ]),
        ],
        "outro": ["That's the Route 66 Pickleball Tour. Thanks for riding along with us."],
        "postcards": True,
        "tomorrow": None,
    },
]
