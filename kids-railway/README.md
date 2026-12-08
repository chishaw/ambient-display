# Noam's Train Tracker V1.5.2

Independent educational UP-N railway display, extracted from Ravinia Railway V18.6 (source commit 2a2f16bb7d8c71e1879006bd64d2a0d449668147). Original tracker remains unchanged. The local railway-engine.js preserves the official timetable and GPS projection logic, while ../trains/stations.js and ../trains/schedule-fallback.js supply shared route and timetable data. Worker: https://ravinia-railway.cubland.workers.dev/ . No separate data service.

Wooden Railway and Miniature Metra; regional/full view, custom observation points, English/Hebrew/Spanish lessons and browser-native voices. Sound is on by default for intentional taps; automatic expected-arrival bell and GPS approach/passage bell/horn are off by default. Quiet hours are optional and use Chicago time. A solid train is a reported GPS position, a dashed train is estimated. Train art is representative, not actual consists. Automatic GPS sounds require fresh GPS observations. Browser autoplay restrictions may require interaction before automatic sound is available. Preferences use kids-railway-v1; the official timetable cache is shared intentionally.

Sound credits: [Electronic Railroad Crossing Bell Constant Ringing](https://freesound.org/people/WeenyBeany/sounds/737301/) by WeenyBeany, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); [Nathan P5](https://commons.wikimedia.org/wiki/File:Nathan_P5.ogg) by HarveyHenkelmann, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Local recordings reused from ../trains/sounds/; playback shortened and volume reduced. A synthesized fallback is used if audio cannot play.

Device testing: verify both themes and directions, tapping trains/stations, sound mute and quiet hours, language voices, regional/full range, custom points, fallback and Fully Kiosk horizontal app-switch swipe. No claim of confirmed physical passage from timetable-only data.

## V1.1 interactive scenery

Tap locomotive for the licensed horn, coaches for synthesized wheel clatter, train number for spoken train information, station house for spoken name, trees for synthesized birds, sun/moon for a fictional day/night illustration, and the clearly separate toy crossing for a five-second bell and gate demonstration. Toy signal teaches the meaning of colors; it does not reflect real signaling. All effects respect mute and quiet hours. Movement interpolates only between received positions on the same map, direction and source; no invented GPS positions or extrapolation. Animation respects reduced-motion preference. Horizontal swipe events remain passive. Device playback and layout remain to be tested.

## V1.3 train themes and gallery

Seven selectable visual themes: wooden, miniature Metra, steam, freight, Japanese Shinkansen, French TGV and Israel-inspired passenger train. These illustrations represent UP-N services in tracker mode, not actual foreign or freight services. Explore opens a separate model gallery with arrows, multilingual facts, Listen, Sound and Use theme, available even with no upcoming trains. Steam and high-speed/electric sounds are synthesized; diesel themes reuse the licensed horn. Solid/dashed status and direction are preserved. No live engine logic changed except permitted theme selection and version. Device rendering and sound require testing.

## V1.4 station artwork

Copies the original photo-based SVG elevations of Ravinia, Glencoe, Highland Park and Kenilworth from Ravinia Railway into `station-art.js` (source commit 794ce2b584175d2c5c60f9afa49f58e1c07e8df5). The selected observation station is shown as a larger tappable depot for all seven themes, with day/night window colors. All other stations and custom observation points use a labeled generic depot. The illustrations are not photographs or exact architectural drawings. The original `/trains/` files remain unchanged. Play Railway was added in V1.5.

## V1.5 Play Railway and Stop Sound

Separate imaginary railway with a clearly marked mode switch, seven engine themes, 1–5 cars, start/pause, brake, reverse, three speeds, toy signal stopping point, manual crossing gate, and tappable scenery. It functions independently of the Metra feed; automatic live alerts are suppressed in play mode. Train reverses at the ends of the track; no real position is inferred. Play mode, speed and car count persist, but train starts stopped on reload. Stop Sound cancels speech, recorded clips, pending fallback callbacks and tracked Web Audio oscillators; automatic alerts are suppressed for 15 seconds, then resume if enabled. Mute and quiet hours still apply. Stop Sound is also accessible in settings and the train gallery. Physical device/audio testing pending.

## V1.5.1 international train artwork

Original SVG drawings of the historic orange SNCF TGV Sud-Est and modern Israel Railways Siemens Desiro HC. TGV: angled cab, orange/gray/white bands, articulated coaches and roof pantograph. Desiro HC: rounded blue cab, single-deck end units, red doors and double-deck middle coaches. Shortened model consists preserve existing touch targets and user-selected car counts; they are not scale drawings. Reference images only, no external image assets embedded: https://commons.wikimedia.org/wiki/File:TGV_original_livery_1987.jpg ; https://www.187-prestigemodels.eu/en/shop/pc/85/111/sncf-tgv-south-east-tgv-sud-est-tgv-pse-/2-rail-direct-current-dc-analog-no-integrated-sound ; https://railcolornews.com/2020/01/10/il-expert-the-desiro-hc-for-israel-on-tests-at-wegberg-wildenrath/ ; https://press.siemens.com/global/en/feature/siemens-and-israel-railways-sign-contract-60-double-decker-regional-trains . Existing sound effects and real/play separation unchanged.

## V1.5.2 crossing and play layout

Tracker toy crossing toggles red/down or green/up on repeated taps; bell uses the existing short recording and stops on a second tap. Play crossing closes automatically before the leading end reaches the road and stays closed until the final car clears, including when stopped across the road. Manual gate remains available but cannot raise an automatically occupied crossing. Crossing lights are separate from the manually controlled railway signal. Play has a wider 1400-unit track, no real diagram above it, and an explicit return button. Original real tracking and train illustrations unchanged. Browser/device testing pending.
