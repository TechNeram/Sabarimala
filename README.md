# Sabarimala pilgrimage simulator

A standalone browser-based research prototype. No build, account, database, map key or internet connection is needed to run the included HTML. The external references open only when selected.

The simulation starts automatically at 06:00 IST with **Peak rush · 110,000** and advances one simulated minute per second. Choose **Pause** to inspect the route. **Restart** and scenario changes leave playback paused so you can adjust the settings before pressing **Start**.

## Simulate my pilgrimage

Open **Simulate my pilgrimage** above the scenario selector. Pick an inbound stop, arrival time in IST, age and walking speed, then choose **Run my journey**. A time earlier than the simulator clock means the next day. At 100% speed, the walker uses the configured pace for their age band. The speed control replaces the random variation applied to other pilgrims. Weather, walking conditions, rest and crowding still affect progress.

The trial copies the current run, including existing queues, holds, active incidents and future arrivals. One pilgrim with admission already arranged joins the selected stop, waits for space if needed and requests darshan. The journey excludes earlier travel, booking and parking. The original clock and population stay unchanged while the dialog is open. No form data is sent to a server.

Results separate arrival at Sannidhanam from the start of darshan service. The return durations to Pamba and Nilakkal start at the end of that service. Expand a stop for each queue wait, time in service, any overlapping scheduled closure and the outgoing walk or ride. Peak load compares observed occupancy to the stop's configured capacity. Path occupancy is sampled in the walker's own section. Delays while stationary on paths or in vehicles are separate from queue waits.

The arrival wave runs once for 24 hours from the scenario start. The model stops at seven simulated days. A closed route or missing service can produce a partial journey with no time for later stops. Results are illustrative and have no live data or independent validation.

## Try the queue model

Open **dist/index.html**. Choose **Blocked trail · Marakkoottam**. The clock jumps to minute 15 of a 35-minute obstruction. The default run has 268 stationary walkers and roughly 92 m of queue at this point. These values are simulation outputs. Use **+15 min** twice to watch the queue grow and then start to clear. **Incidents** lets you end the event early or start a new one.

- **Path queues** lists walking paths and road connections. Select a path to centre the map on its busiest section or active obstruction. The **Crowding** layer highlights stopped walkers in red. On each strip, the entrance is on the left. Grey means empty, green means moving and amber and orange start at 70% and 85% of modelled storage. **Export sections** saves current counts, density per square metre and the stopped count for every path section.
- **Follow** opens logged journeys. At close zoom, select a visible person to start tracking from that minute. **Show on map** and the ◎ control centre the camera on that person. Movement follows the actual walking line, vehicle or queue rank. Camera zoom remains available across the entire network.
- **Settings → Walking paths** edits the length, number of lines and nominal travel time. Length and line-count changes require a restart. **Arrivals** enables the optional Swamy Road uphill connection.
- **Compare → Compare five strategies** starts each trial at the displayed minute. The baseline, metered releases, increased fleet, increased service units and combined trial use identical people and scheduled events. Total delay counts waiting person-minutes during the test, including people still waiting at the end. The table also reports departures, darshans, remaining people, peak path queues and peak local density. The lowest waiting time alone does not establish a preferred policy.
- **Results → Calibration checks** runs an isolated hour at the steps. For other gates, enter matched departure counts for the elapsed simulation period. The display shows errors and mean absolute error across measured gates. Manual counts expire when the panel closes.

## Run an experiment

1. Open the bundled HTML in a current desktop browser. Select **Only 5,000 at Nilakkal**. This sets all other stops and future arrivals to zero.
2. Press **Start** or **+1 hour**. Select **Nilakkal**, **Pamba** or **Sannidhanam** at the top for a detailed scene. Select the place in the left column for counts. Use **Follow** and **Show on map** for a sample traveller.
3. Use **Set starting crowds** to enter an exact count at any stop. Check **New arrivals over 24 hours** separately. **Clear all places** zeros both. Apply and restart. Use **Add people** for an unscheduled influx during a run.
4. Select **Age & pace** for four population shares, pace and variability. **Police** assigns on-duty officers to individual stops. Use **Facilities** to vary service rates and capacity or **Transport** to vary buses, private vehicle groups and parking. Place settings include walking times, holding areas and release limits. **Apply now** changes future releases and service starts during a run. Existing services retain their end times. Each traveller retains the nominal pace assigned on entry to a path. Local queues, weather and breakdowns can still add delays.
5. Use **Compare** to rerun two fresh 24-hour trials with the same arrival sequence. Its test case starts with no assistance at the steps. Edit that value for other experiments. Use **Results** for the journey by age, queue peaks, waiting and service counts. Export time series or service totals as CSV.
6. **Save settings** writes the selected configuration to JSON. Use **Load** in the settings dialog to restore that configuration. Settings exclude the clock, current queues, live holds, incidents and unscheduled injections. Restart applies the latest configuration from time zero.

## Map and forecast

The **Full route** is a single continuous drawing. Scroll, pinch or use the plus and minus buttons to move from 1× to 64×. Drag to pan, use the inset map to move across the route, or press 0 to fit the whole route. Click a stop or search in **All places** to inspect it. The three top shortcuts move the same camera. Turn off **Routes** to inspect the architecture. The map geometry is illustrative. Pedestrian figures use simulated IDs, lines, positions and service queues. The renderer reduces overlapping symbols at compressed scales. Counters include every person.

**Midday closure** starts at 12:45 IST. Open **Forecast** and select **18 holy steps**. Advance by 15 minutes to reach the closure. Step forward to see people waiting at the steps and then upstream at Nadapanthal. The gate reopens at 15:00. **Hold 15 min** lets you test an additional pause in departures. It can be ended early. An existing schedule or lack of space at the next stop can still prevent release.

**Crowd alerts** runs a separate copy of the current simulation 15, 30, 60 or 120 minutes ahead. It checks every simulated minute for occupancy at or above adjustable watch and high thresholds, a full holding area and queues with five consecutive minutes of zero departures. The forecast also flags five consecutive minutes with stationary walkers on a path and local zones reaching their share of the holding limit. Scheduled closures may cause delays. By default, watch starts at 70% and high at 85% of the assumed holding limit. These are example thresholds with no validated safety interpretation. The charts show occupancy. The dashed line marks the selected high threshold. You can export the forecast to CSV. It is conditional on the current model, seed and interventions continuing unchanged.

## Timings and queues

**Timings** controls departures at each place and separate service hours for spot booking, darshan and meals. A blank field uses the displayed default. Examples include `07:00-12:00, 14:00-19:00` and `22:00-04:00`. The values `all` and `closed` override the default. An interval includes its start and excludes its end. The release and hold columns allow repeating phases measured in minutes from midnight IST. A hold of zero keeps the gate available throughout its open hours. No timed limit means no cutoff was assumed. Always check current official notices for a real trip.

Spot applicants on the road route travel to Nilakkal before joining its separate booking queue. Virtual admission is modelled upstream. The model separates ticket checks, bus boarding, a Pamba holding area, uphill waiting bays, the barricaded approach to the steps, darshan and return traffic. Each service and gate uses a first-in, first-out queue. Barrier dimensions are illustrative.

The **Sources & limits** panel contains the timing table and links to dated sources, including the [seasonal temple schedule](https://sabarimala.kerala.gov.in/pooja-timing.php?lang=en), [spot booking notice](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b150aea1a9053.91573863.pdf#page=2), [Erumeli route report](https://www.sabarimalauptodate.in/2026/11/sabarimala-to-open-for-mandala-kalam-on.html), [revised Sathram entry hours](https://newsonair.gov.in/keralam-revises-sabarimala-forest-route-timings-entry-allowed-only-between-7-am-and-12-noon/) and [phased release arrangements](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b2634f95ed7a1.01182147.pdf#page=2). Seasonal exceptions and real-time restrictions are outside this model.

## Movement and disturbances

All 26 walking connections, including the alternative climb, use ordered lines with an assumed 0.75 m centre spacing and 0.8 m of width per line. The model assigns a line on entry and advances the front of each line first. A person's position is bounded by individual pace, the person ahead, any active barrier and available receiving space. Age, pace variation, accumulated walking and rest affect subsequent travel. A one-minute step admits a group into the first minute of reachable space. Walking approaches at merges alternate priority. The stair release rate is modelled separately from the walking path through the upper court.

Sections have equal length within each path and are at most 30 m long, with at least four per path. Density divides the actual number present by section area. The queue reach is measured back from a barrier or destination to the furthest stopped walker. It can span gaps. Station zones use assumed shares of the entered area. Service queues and users receive 38% where present. Booking receives 17% at Laha and Nilakkal. The departure queue receives the remainder. The reported density is sensitive to these assumptions.

Rain sets walking speed to 60% for the duration, locally or on all paths. A medical incident halves the gate rate. A blocked path stops crossing at the midpoint. A gate closure pauses new departures. Vehicle breakdowns delay the first available group on the selected connection. A shuttle fault also reduces fleet availability by one. These experimental settings are independent of official operating procedures.

The top-bar waiting count includes stationary travellers. It overlaps with in-transit counts. The chart separately identifies queues at stops. The counts CSV includes stationary walkers, delayed riders, total waiting, accumulated delay and local peak density. The population ledger counts every active person once, including all people in transit.

## Reference checks

The [December 2026 police briefing](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b24d162126be5.07357756.pdf#page=2) reports an assisted estimate of 4,000–4,100 per hour. [Illiyas, Mani and Babu (2020), Table 4](https://www.researchgate.net/publication/348525529_Crowd_Management_-An_Application_to_Sabarimala_Mass_Gathering_Pilgrimage_India) reports maximum assisted and unassisted rates under different densities. The controlled test uses 12,000 people waiting, open access and ample receiving room. With the default population it produces 4,008 assisted releases in an hour and 2,626 unassisted. The unassisted mean of 43.8 per minute is below the historical range of 45–55. The simulator compares a sustained mean with reported maxima, so this is only a consistency check.

The calibration panel searches assisted ceilings from 64 through 80 per minute against the hourly midpoint. With default assumptions, 71 produces 4,065 releases. This in-sample fit leaves the default ceiling unchanged. Route geometry, flows elsewhere, incident effects and local density thresholds still need independent field data.

## Interpretation

One person can be waiting, receiving a service, travelling, or departed. Motor vehicles reserve arrival space. Walking queues can fill the approach all the way back to the previous gate. The arrival wave lasts 24 hours. The simulation continues until everyone exits or seven simulated days elapse. A permanently closed gate can keep people waiting. The main balance is checked every minute. The diagram compresses distances and shows the uphill and downhill sides of the same hub separately. For geographic reference select a station with a linked OpenStreetMap landmark.

The model uses discrete minutes, individual queue events and longitudinal movement within lanes. It omits local pedestrian contact, trip cancellation, route deviations, weather forecasts and real-time data assimilation. Its site views approximate buildings and landscape. Arrival distributions, age, fitness, the response to each officer, service capacities without a published source and other settings are experiment inputs. This is an early digital twin prototype. It requires field measurement, calibration, uncertainty analysis and independent validation before operational use. See **Sources & limits** inside the simulator for government route documents, field-study references and discrepancies in reported capacities.

## Source and checks

The self-contained web entry point is index.html at the root of the GitHub Pages package, or dist/index.html after a source build. Source files are under src. The browser needs no libraries. Run the following from the source directory using Python 3 and Node.js 20 or later.

```sh
python3 pack.py
node tests/simulation.cjs
node tests/route.cjs
node tests/flow.cjs
node tests/journey.cjs
node tests/analytics.cjs
```

The tests exercise population balance, all 30 starting locations, a complete 5,000-person trip, admission schedules, police assistance, mixed speeds, parking, facility queues, route choice, full stops, no buses, quota rollover and high demand. Route checks cover the camera, each stop and path, entry windows, phased release, legacy settings, alerts and forecast agreement with an independent simulation. Flow checks verify ID uniqueness, line spacing, full queues and recovery on each path, breakdowns on each road, incident expiry, area counts, forecast agreement and isolated strategy trials. A test pass checks program behaviour only. It does not establish predictive accuracy.

## Website visits

The [GoatCounter dashboard](https://techneram.goatcounter.com/) shows visits to `/Sabarimala/`. The public site loads the counter asynchronously. Both the directory URL and its `index.html` use the same path without query parameters. Local files, development servers and other hosts skip analytics.

The first completed personal journey per page load sends the event `personal-journey-completed`. The event contains a fixed name and title. It excludes age, pace, starting place, time and results. Cancelling or receiving a partial journey does not trigger it. Visits are estimates and can be missed when analytics is blocked.

## Updating GitHub Pages

The [public simulator](https://techneram.github.io/Sabarimala/) serves the root of the `gh-pages` branch. After running `python3 pack.py`, testing the build and committing the source and `dist/index.html` on `main`, push the changes and publish the contents of `dist`.

```sh
git push origin main
git subtree push --prefix dist origin gh-pages
```

## Model records

Version 0.4, 20 December 2026. Added personal journeys with individual age and walking pace, timed queues, local crowding and separate arrival, darshan and return estimates. The simulation disclaimer remains visible on small screens.

Version 0.3, 20 December 2026. Added individual movement across the route, finite queues, density by section, timed incidents, strategy trials and calibration checks. Earlier saved settings use the new default path dimensions.

Version 0.2, 20 December 2026. Added continuous route zoom, new forest checkpoints, daily schedules, release controls, the midday closure scenario and crowd forecasts. Saved version 0.1 settings load with the longer forest legs split at the new gates. Source report dates refer to the 2026–27 season unless marked historical. Place references © OpenStreetMap contributors, ODbL. The map backdrop and schematic geometry are original illustrations. See the linked official maps before interpreting the logical route.
