# pairadox

## Rooms, maps and reviews

Start the existing Vite project with `npm run dev -- --open "/#/rooms"`. Open a room, then choose **Map & commute** or **Reviews**.

### Google Maps setup

The project works without a key. An OpenStreetMap embed shows a neighbourhood reference pin. Directions and nearby place searches open Google Maps. Straight-line distances use known public landmarks or latitude and longitude pairs. For an exact trip, enter your own start and end points.

For routes and nearby businesses inside Pairadox, use a Google Cloud project with billing enabled. Check pricing and quotas with the project owner first. Requests for maps, routes, place details and reviews may incur charges.

1. Enable Maps JavaScript API, Places API (New) and Routes API. Use a browser key restricted to those APIs and the website origins you actually use, including your local Vite URL and your Vercel domain. Use separate keys for development and production.
2. Copy `.env.example` to `.env.local` and set `VITE_GOOGLE_MAPS_API_KEY`. For production, set `VITE_GOOGLE_MAP_ID` to your JavaScript map ID. The default is Google's demo map ID.
3. Restart Vite. For Vercel, set the variables in the appropriate deployment environment and rebuild. Vite embeds these values in public JavaScript. Never put server credentials or unrestricted keys here.
4. Check a room's walking route to SRM, switch to driving, then try a pharmacy and expand its hours and reviews. If data is unavailable, use the direct Google Maps link. The app uses the Maps JavaScript beta channel for Place.isOpen. It checks status every minute against returned hours. Refresh fetches fresh results. Nearby searches return up to eight places within 5 km, ordered by straight-line distance. Choose Get route to see travel distance.

Google supplies route and place details. Availability varies by place. No medical availability or building safety is guaranteed. See [Routes](https://developers.google.com/maps/documentation/javascript/routes/start), [Nearby Search](https://developers.google.com/maps/documentation/javascript/nearby-search), [place reviews](https://developers.google.com/maps/documentation/javascript/place-reviews) and [key security](https://developers.google.com/maps/api-security-best-practices).

### Data and privacy

The sample flats are fictional. The default origins are public railway stations. Posters can optionally supply a different public landmark. Keep private home addresses out of listings and comments. Route inputs go to the relevant map provider and are not saved to a listing.

Student ratings, comments, helpful votes and moderation flags use the existing browser-local demo profiles. Switch profiles in the same browser to try them. Cross-device sharing and real moderation require a backend with authenticated users. In-app flags do not reach emergency services or campus staff.

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Public reference points via Mapcarta — [Kattankulathur](https://mapcarta.com/N5273746526), [Potheri](https://mapcarta.com/N5311775878), [Guduvancheri](https://mapcarta.com/36060970), [Urapakkam](https://mapcarta.com/36061326) and [SRMIST](https://mapcarta.com/W35460706).
