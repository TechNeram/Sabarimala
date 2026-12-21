# Sabarimala pilgrimage simulator

Open `dist/index.html` in the repository, `index.html` in the extracted ZIP or the standalone HTML file in a browser. No build, account, database, map key or internet connection is needed to run the included HTML. Weather forecasts and downloadable terrain are optional. Both controls also work offline with the built-in model.

The simulator opens automatically on [GitHub Pages](https://techneram.github.io/Sabarimala/), the local preview server and standalone files. Every reload returns to the simulator.

Choose **Live** in the top-right corner to open the optional district view. Its clock shows the time and date at Sabarimala in IST (UTC+05:30). It follows the device clock at normal speed, including after sleep and across midnight. Use **Simulator** in the same corner to return to your previous scenario, playback speed, camera and pause state.

Simulation starts at 06:00 IST with **Peak rush · 110,000** and advances one simulated minute per second. Choose **Pause** to inspect the route. **Restart** and ordinary preset changes leave playback paused so you can adjust the settings before pressing **Start**.

## Analysis

Choose **Analysis** in the simulator. On a phone, look below the scenario controls. The running simulation pauses while the dialog is open. Closing the dialog resumes the original playback state unless you explicitly start a branch.

- **Replay** records one snapshot per minute at all 30 stops. Drag the slider, enter a day and time, or jump to a recorded change. The longest queues include people stopped on the outgoing link. The map labels count those waiting at the stop itself. **Continue from here** rebuilds the crowd from the initial settings, seed and changes up to that minute. The simulator verifies the counts before switching. **Restore previous run** recovers the most recent branch. A restart or reload clears the in-memory timelines.
- **Side by side** uses the selected replay minute. A keeps its rules. B can change a gate limit, officer count, fleet size or dispatch interval. The two maps share playback, a selected stop and a zoom level. Both inherit the same scheduled incidents. Edits made after that starting minute are excluded. **Continue with B** begins at the chosen starting minute with the tested settings.
- **Optimize** ranks a finite set of release, dispatch and reserve staffing options, including the original configuration. Choose total waiting, crowding above 85% of simulated holding limits, or darshan completions as the objective. Waiting and the number of people above the threshold accumulate in person-minutes. Existing posts stay filled. If all posts have their modelled complement, extra officers add no benefit. Select **Compare** beside a plan to play it against the original. The search can miss better plans.
- **Stress test** runs 20, 100, 200 or 500 trials from minute zero with the current settings. Set the variation in daily arrivals, maximum rain, chance of a disruption and random seed. Each trial uses a new rain profile. Ad hoc interventions from the timeline are excluded. Cancelling keeps completed trials. The histogram, median and 95th percentile describe sampled peak queues under these assumptions.
- **Emergencies** compares a temporary medical disruption, path obstruction, gate closure, breakdown or evacuation with normal operation. A medical disruption halves gate throughput. Evacuation replaces normal exits at one stop for the chosen interval. Ready pilgrims enter a hypothetical refuge at a limited rate until it fills. Arrivals and services continue. The model counts sheltered people separately for the rest of the trial. It has no physical evacuation path, clinical model or validated safety threshold.
- **AI forecast** uses nearest-neighbour regression for 15, 30 or 60 minutes ahead. Simulation history estimates headcounts up to the selected replay minute and uses no later frames. For a short history, four published daily arrival totals drive separate four-hour simulations. The first three supply training pairs and the fourth supplies test pairs. These reference trajectories are synthetic. For reported waits, explicitly select **District queue reports** to request the latest 24 hours or choose a local CSV from **Live → All readings**. These sources predict minutes of waiting. If there are too few dated observations, the tool says so.

For a single series, the model trains on earlier sample pairs, leaves a gap to avoid overlapping test outcomes, and evaluates on the final quarter. It reports mean absolute error against repeating the latest reading and the 90th percentile of absolute errors. It then refits on all eligible pairs. A lower test error alone cannot establish accuracy at the site. Use these tools for simulation experiments only.

Each tool offers a CSV export. Computation runs locally in a worker when available. District history is requested only when selected for a forecast or while using Live.

## Experiments and reports

Choose **Analysis → Experiments**. Queue causes, Sensors, Regulation and Map editor start from the selected replay minute. The original crowd stays paused. The new experiments run locally and leave it unchanged. Choose **All rows CSV** for individual measurements.

| Tool | What the experiment measures |
| --- | --- |
| Queue causes | Counts waiting person-minutes at the selected stop, its services and outgoing connections. Follows evidence of blocked downstream capacity. Reruns the same population with one test change and compares delay locally and across the route. Attribution is a model explanation. Other causes can coexist. |
| Sensors | Samples the simulated population and counts entries and exits per interval. Sets timing, bounded independent percentage errors, latency, packet loss and a repeatable seed. Compares camera error at capture with the error from using the latest available reading. Missing values stay blank. |
| Regulation | Compares original limits with adaptive limits at one or all gates. Each minute the controller projects occupancy by extending the last observed net entry rate through the reading age and look-ahead. It restricts release when any receiving stop reaches the trigger and relaxes it ten percentage points below. Readings older than the latency plus two sample periods expire. Without current data the gate uses the original rules. This never overrides closures. |
| Map editor | Proposes extra walking paths, intermediate gates and changes to holding limits, floor areas and stop release rates. **Test proposal** runs a synchronized comparison against the original. |
| Safety checks | Monitors user-defined queue and density limits in a finite set of runs and replays individual violations. A clean search gives no guarantee outside the tested inputs or the selected observation window. |
| Validation | Aligns reported waits with the corresponding minute of a simulation replay. Shows error by checkpoint, overall mean absolute error, root mean square error and signed bias. |

### Draw and test a route proposal

1. Choose **New path**, a starting stop and a downstream destination. Tap the map to add bends. Set the fraction of departing people who use this path, walking time, distance and number of lanes. The drawing is schematic. Only the explicit dimensions, walking time and connectivity affect the model. Choose **Add / update**.
2. Choose **Path gate**, select an existing or proposed link and tap along it. Set the maximum number of crossings per simulated minute. Zero blocks new crossings. Walkers already beyond the gate continue. One proposed path per origin and one intermediate gate per path are supported. Forward-only connections preserve the temple visit and prevent cycles.
3. Choose **Holding area** and tap a stop or select it from the list. Capacity changes future admissions. Floor area changes the density calculation. Save changes before testing. Choose **Undo**, **Clear**, **Save JSON** or **Load JSON** to manage proposals. Saved designs use version 1 of the layout format. They are separate from the main scenario settings.

### Check a proposed layout and controller

Safety checks begin at minute zero. The first run uses the current scenario configuration. Subsequent runs vary arrival totals, rain and random disruptions. When enabled, the controller also receives different sensor errors. The experiment uses the last sensor and regulation settings tested in this tab. Select the edited layout and adaptive rules together to exercise both. Ad hoc changes made during the original timeline are excluded.

A violation requires a value strictly above its limit for the chosen number of consecutive samples at the same location. The initial state is sampled at minute zero. Queue checks count waiting people per stop and stopped travellers per connection separately. Density checks use each station zone and the highest segment density on each walking link. The replay identifies the first confirmed violation in each run. The checker compares the reproduced statistics with the saved result before showing the timeline. Cancelling retains completed runs. Example limits are arbitrary demonstration values.

### Compare historical waits

Choose **District · 24 hours** to request dated observations on demand, or import an existing CSV exported from **Live → All readings**. Leave the start date blank to use the 24-hour IST window with the most records, measured from the original scenario start time. Each checkpoint contributes at most one reading per minute. The replay starts from the original settings and seed and repeats logged changes. The observations only score the output.

The simulated proxy measures how long it takes to serve everyone already waiting in the selected queue at the reported minute. It uses the spot queue at Nilakkal, darshan at Sannidhanam and departure queues elsewhere. An empty line scores zero. A queue that fails to clear within the follow-up or a report after the simulation ends remains unpaired. Reported wait definitions can cover different parts of the journey. Meaningful field validation also requires representative arrivals, interventions and comparable wait definitions.

### Export an experiment report

Choose **Analysis → Reports**. Select any combination of the current snapshot and the latest 20 completed analyses. **Download report** creates a portable HTML document with charts, measurements, settings, findings and up to 30 detail rows per experiment. Open it offline or use the browser's print dialog to save a PDF. Use CSV for the full data. Reloading clears the in-memory results and proposed layout.

## Weather and congestion

Choose **Weather** on the map. Select a rainfall preset or enter 0–150 mm/h. Choose the whole route, Pamba and the lower slopes, the upper approach and temple, Erumeli or Sathram. Set a duration, then use **Compare 1 hour** to run a dry reference and the selected weather from identical copies of the current crowd. Total waiting includes people still in queues at the end of the hour. Slower arrivals can shorten queues farther ahead even as journeys take longer. Check completed darshans and departures alongside waiting.

**Apply weather** replaces the weather profile from the current simulation minute. **Dry** clears that profile. A restart replays the saved start minute and duration. A separately scheduled heavy rain incident remains active. The model uses the stronger slowdown when they overlap. The comparison's dry reference removes both. Weather settings travel with exported JSON, personal journeys and crowd experiments.

At rain rate `r` in mm/h, the model multiplies walking speed by `f = 1 − 0.45r / (r + 8)` and targets `0.75 × (1 + 0.6 × (1 − f))` metres between walkers. At 12 mm/h this gives 73% speed and about 0.87 m spacing. The model applies these assumptions to new arrivals and people already walking on all 26 paths. Walkers never move backwards to make a larger gap. Gates retain people when there is no room to join the path. Bus times stay unchanged. These parameters are illustrative and need field calibration.

**Get forecast** sends four fixed route coordinates to [Open-Meteo](https://open-meteo.com/en/docs). The browser requests four calendar days to cover a late start tomorrow plus the following midnight. It combines hourly rain and showers, assigns each total to the hour ending at the reported time and previews a single 24-hour window in IST. The selected start is the next occurrence of the simulator clock today or tomorrow. The input is frozen on application and becomes dry after 24 simulated hours. A failed request leaves the run unchanged. Forecast data is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [free API](https://open-meteo.com/en/terms) is for non-commercial use.

## Explore in 3D

Choose **3D** above the map. It opens at the selected place or starts at Sannidhanam. Choose **Full route** for all branches or **Ascent** for Pamba to the temple. Select a stop, then use **Zoom here** for a closer view. Drag to orbit and tilt. Select **Pan**, hold Shift while dragging or use the arrow keys on the map to move. Scroll, pinch or use + and − to zoom. Press 0 to fit the route. The number between the zoom controls is the camera distance. Click the elevation badge to inspect the main ascent, the return and both forest route profiles. Selecting a stop there moves the camera.

The plan and 3D views share the same clock, queues, walkers, vehicle groups, weather and tracked pilgrim. A depth buffer hides objects behind walls, buildings and terrain. Dense groups are sampled on screen. The counts still include all simulated people. Buildings and path layouts are illustrative. The simulation uses configured walking lengths and base times independently of the rendered slopes.

The default terrain is an approximation using landmark coordinates, assumed heights and the broad valley and ridge sequence in the [Sabarimala landscape study](https://ntca.gov.in/assets/uploads/Reports/sabarimala/Vol2_Mod3_Landscape_module.pdf#page=14). Selected landmarks are from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The hosted site requests six [Mapzen terrain tiles on AWS](https://registry.opendata.aws/terrain-tiles/) when 3D first opens. In a local copy, select the elevation badge and **Load terrain** to request them. SRTM data courtesy of the U.S. Geological Survey. See [terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The browser decodes Terrarium PNGs, interpolates the heights and levels the ground around modelled buildings. The built-in profile stays available if any tile fails. Elevation and paths are unsuitable for navigation.

## Simulate my pilgrimage

Open **Simulate my pilgrimage** above the scenario selector. Pick an inbound stop, arrival time in IST, age and walking speed, then choose **Run my journey**. A time earlier than the simulator clock means the next day. At 100% speed, the walker uses the configured pace for their age band. The speed control replaces the random variation applied to other pilgrims. Weather, walking conditions, rest and crowding still affect progress.

The trial copies the current run, including existing queues, holds, active incidents and future arrivals. One pilgrim with admission already arranged joins the selected stop, waits for space if needed and requests darshan. The journey excludes earlier travel, booking and parking. The original clock and population stay unchanged while the dialog is open. The simulation runs on the device. Age and walking speed stay local.

Results separate arrival at Sannidhanam from the start of darshan service. The return durations to Pamba and Nilakkal start at the end of that service. Expand a stop for each queue wait, time in service, any overlapping scheduled closure and the outgoing walk or ride. Peak load compares observed occupancy to the stop's configured capacity. Path occupancy is sampled in the walker's own section. Delays while stationary on paths or in vehicles are separate from queue waits.

The arrival wave runs once for 24 hours from the scenario start. The model stops at seven simulated days. A closed route or missing service can produce a partial journey with no time for later stops. Results are illustrative and have no live crowd measurements or independent validation.

## Language, comparisons and sharing

Use **മലയാളം** or **English** in the header. Changing language preserves the running simulation, map position and queues. The browser remembers the choice when local storage is available. Search accepts either language. The detailed technical references, CSV headers and configuration keys remain in English.

In **Simulate my pilgrimage**, choose a 30, 60 or 120 minute interval and press **Compare times**. The simulator tests up to four arrivals, beginning at the selected time and filling earlier slots when the demand window ends. Each trial starts with a separate copy of the paused model. The shortest wait includes queue time and stopped time in transit. Ties are highlighted. Incomplete trips remain inspectable and are excluded from the ranking. Late journeys may encounter less demand after the initial 24 hours.

Open any journey result and use **Share via WhatsApp** to review or copy a summary. Opening WhatsApp passes that summary to the service. It includes the scenario, starting place, times, wait estimate and public simulator link. It omits age and pace. Choose a recipient and send the message in WhatsApp.

## Historical days and reported waits

**History** includes four daily totals from [Kerala’s media centre](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b0ff742759419.33861893.pdf#page=3) and its [11 December report](https://www.sabarimala.kerala.gov.in/uploads/press/pdf_6b1f895c7bd609.33015362.pdf#page=1).

| Date in 2026 | Reported pilgrims |
| --- | ---: |
| 16 November | 23,381 |
| 30 November | 88,531 |
| 1 December | 83,579 |
| 11 December | 101,540 |

**Start day** replaces the run and begins at midnight IST on an empty network. The total sets the scale of the modelled arrivals. For 30 November, the reported 2,910 pilgrims via Pulmedu give a rounded 3% share for the Sathram route. Other route splits and the hourly distribution are assumptions. Reopen History to compare arrivals generated with the people who have reached Sannidhanam so far. Starting with no one in transit means some simulated arrivals will reach the shrine the next day. These scenarios cannot reconstruct observed queue lengths or establish prediction accuracy.

## Live route and reported waits

Choose **All readings** or **Queue updates** to check the [Pathanamthitta district map](https://sabariportaldcpta.in/#routes). Its nine cards cover Nilakkal spot booking, Pamba, Ganapathi Temple, Neelimala, Appachimedu, Marakkoottam, Saramkuthi, Nadappanthal and Sannidhanam. Select a stop in the sidebar or on the 2D or 3D map to focus it. The forest and return routes have simulated movement only. **Animation** hides or shows the illustrative pilgrims and vehicles.

- A dated wait uses the portal’s update time and the relative age printed on its control-room card. The report time is approximate. The collection time is shown separately. The browser checks for new reports about once a minute while the live view is visible. Automatic collection and caches can lag.
- **Est.** marks a portal estimate. No value means the report is missing, old or unconfirmed. At 45 minutes the view hides a wait and removes its effect on motion. The dashboard clock cannot revive an old control-room report. Waits may overlap, so adding them can double count a delay.
- **All readings** shows available weather, KSRTC arrivals and departures at Pamba, and the previous 24 hours of dated queue reports. The CSV uses approximate report times in IST. Historical changes compare successive distinct reports. The history can have gaps. The older undated summary and manually pasted text appear only in the dialog. Pasted data never leaves your browser.
- The scheduled darshan countdown uses the daily morning and evening windows displayed on the district page. It cannot confirm entry, closures or special-day changes. Check [official notices](https://sabariportaldcpta.in/#advisories) before travelling.
- The Live map starts an independent peak-rush simulation with 15 simulated minutes of prior movement. A gap longer than 30 minutes, a backward time correction or the end of its arrival wave starts a fresh illustration. Reported holds pause releases at the corresponding stop. Nilakkal pauses only spot booking. The model reduces walking speed by 25% on an outgoing path marked slow. This is an illustrative assumption. Previous counts, current wait values and bus totals never determine the simulated population.
- Live mode requests [Open-Meteo](https://open-meteo.com/en/docs) forecasts at four fixed route coordinates about every 30 minutes. Rainfall for the current IST hour affects the 26 modelled walking paths. Forecasts older than an hour are removed. The district’s own weather figures are displayed separately because their rain accumulation period is unspecified.

No part of the app tracks real individuals. Check the source, timestamps and on-site instructions before making decisions. A simulated trip cannot establish when darshan will occur.

## Staffing and crowd regulation

**Staffing** compares 30 to 180 simulated minutes. An unchanged trial ranks stops by accumulated queue person-minutes. A second trial adds available reserve officers at queued stops where assistance is below its modelled ceiling. An optional budget caps the additions and no existing posts are removed. The standard peak scenario already has full assistance. To test a shortage, reduce one or more assignments under **Police**, apply the change, then open **Staffing**.

The model also tests metering and, where possible, metering with additional staff. Metering halves releases towards a stop at 85% of its assumed capacity or a path with five consecutive minutes of stopped walkers. The model sums occupancy above 85% of each stop’s capacity in person-minutes. It favours lower excess occupancy, then less waiting. A candidate that worsens either measure, peak stopped walkers, peak density, completed darshans or departures is excluded. Ties favour the original setup. Each trial includes the same scheduled events. These comparisons are experimental, leave the current run unchanged and cannot establish real staffing needs or safe capacity.

## Try the queue model

Open **dist/index.html**. Choose **Blocked trail · Marakkoottam**. The clock jumps to minute 15 of a 35-minute obstruction. The default run has 268 stationary walkers and roughly 92 m of queue at this point. These values are simulation outputs. Use **+15 min** twice to watch the queue grow and then start to clear. **Incidents** lets you end the event early or start a new one.

- **Path queues** lists walking paths and road connections. Select a path to centre the map on its busiest section or active obstruction. The **Crowding** layer highlights stopped walkers in red. On each strip, the entrance is on the left. Grey means empty, green means moving and amber and orange start at 70% and 85% of modelled storage. **Export sections** saves current counts, density per square metre and the stopped count for every path section.
- **Follow** opens logged journeys. At close zoom, select a visible person to start tracking from that minute. **Show on map** and the ◎ control centre the camera on that person. Movement follows the actual walking line, vehicle or queue rank. Camera zoom remains available across the entire network.
- **Settings → Walking paths** edits the length, number of lines and nominal travel time. Length and line-count changes require a restart. **Arrivals** enables the optional Swamy Road uphill connection.
- **Analysis → Five strategies** starts each trial at the displayed minute. The baseline, metered releases, increased fleet, increased service units and combined trial use identical people and scheduled events. Total delay counts waiting person-minutes during the test, including people still waiting at the end. The table also reports departures, darshans, remaining people, peak path queues and peak local density. The lowest waiting time alone does not establish a preferred policy.
- **Results → Calibration checks** runs an isolated hour at the steps. For other gates, enter matched departure counts for the elapsed simulation period. The display shows errors and mean absolute error across measured gates. Manual counts expire when the panel closes.

## Run an experiment

1. Open the bundled HTML in a current desktop browser. Select **Only 5,000 at Nilakkal**. This sets all other stops and future arrivals to zero.
2. Press **Start** or **+1 hour**. Select **Nilakkal**, **Pamba** or **Sannidhanam** at the top for a detailed scene. Select the place in the left column for counts. Use **Follow** and **Show on map** for a sample traveller.
3. Use **Set starting crowds** to enter an exact count at any stop. Check **New arrivals over 24 hours** separately. **Clear all places** zeros both. Apply and restart. Use **Add people** for an unscheduled influx during a run.
4. Select **Age & pace** for four population shares, pace and variability. **Police** assigns on-duty officers to individual stops. Use **Facilities** to vary service rates and capacity or **Transport** to vary buses, private vehicle groups and parking. Place settings include walking times, holding areas and release limits. **Apply now** changes future releases and service starts during a run. Existing services retain their end times. Each traveller retains the nominal pace assigned on entry to a path. Local queues, weather and breakdowns can still add delays.
5. Use **Analysis → Custom A/B** to rerun two fresh 24-hour trials with the same arrival sequence. Its test case starts with no assistance at the steps. Edit that value for other experiments. Use **Results** for the journey by age, queue peaks, waiting and service counts. Export time series or service totals as CSV.
6. **Save settings** writes the selected configuration to JSON. Use **Load** in the settings dialog to restore that configuration. Settings exclude the clock, current queues, live holds, incidents and unscheduled injections. Restart applies the latest configuration from time zero.

## Map and forecast

In 2D, **Full route** is a single continuous drawing. Scroll, pinch or use the plus and minus buttons to move from 1× to 64×. Drag to pan, use the inset map to move across the route, or press 0 to fit the whole route. Click a stop or search in **All places** to inspect it. The three top shortcuts move the same camera. Turn off **Routes** to inspect the architecture. The map geometry is illustrative. Pedestrian figures use simulated IDs, lines, positions and service queues. The renderer reduces overlapping symbols at compressed scales. Counters include every person.

**Midday closure** starts at 12:45 IST. Open **Forecast** and select **18 holy steps**. Advance by 15 minutes to reach the closure. Step forward to see people waiting at the steps and then upstream at Nadapanthal. The gate reopens at 15:00. **Hold 15 min** lets you test an additional pause in departures. It can be ended early. An existing schedule or lack of space at the next stop can still prevent release.

**Crowd alerts** runs a separate copy of the current simulation 15, 30, 60 or 120 minutes ahead. It checks every simulated minute for occupancy at or above adjustable watch and high thresholds, a full holding area and queues with five consecutive minutes of zero departures. The forecast also flags five consecutive minutes with stationary walkers on a path and local zones reaching their share of the holding limit. Scheduled closures may cause delays. By default, watch starts at 70% and high at 85% of the assumed holding limit. These are example thresholds with no validated safety interpretation. The charts show occupancy. The dashed line marks the selected high threshold. You can export the forecast to CSV. It is conditional on the current model, seed and interventions continuing unchanged.

## Timings and queues

**Timings** controls departures at each place and separate service hours for spot booking, darshan and meals. A blank field uses the displayed default. Examples include `07:00-12:00, 14:00-19:00` and `22:00-04:00`. The values `all` and `closed` override the default. An interval includes its start and excludes its end. The release and hold columns allow repeating phases measured in minutes from midnight IST. A hold of zero keeps the gate available throughout its open hours. No timed limit means no cutoff was assumed. Always check current official notices for a real trip.

Spot applicants on the road route travel to Nilakkal before joining its separate booking queue. Virtual admission is modelled upstream. The model separates ticket checks, bus boarding, a Pamba holding area, uphill waiting bays, the barricaded approach to the steps, darshan and return traffic. Each service and gate uses a first-in, first-out queue. Barrier dimensions are illustrative.

The **Sources & limits** panel contains the timing table and links to dated sources, including the [seasonal temple schedule](https://sabarimala.kerala.gov.in/pooja-timing.php?lang=en), [spot booking notice](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b150aea1a9053.91573863.pdf#page=2), [Erumeli route report](https://www.sabarimalauptodate.in/2026/11/sabarimala-to-open-for-mandala-kalam-on.html), [revised Sathram entry hours](https://newsonair.gov.in/keralam-revises-sabarimala-forest-route-timings-entry-allowed-only-between-7-am-and-12-noon/) and [phased release arrangements](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b2634f95ed7a1.01182147.pdf#page=2). Seasonal exceptions and real-time restrictions are outside this model.

## Movement and disturbances

All 26 walking connections, including the alternative climb, use ordered lines with an assumed 0.75 m dry centre spacing and 0.8 m of width per line. The model assigns a line on entry and advances the front of each line first. A person's position is bounded by individual pace, the person ahead, any active barrier and available receiving space. Age, pace variation, accumulated walking and rest affect subsequent travel. A one-minute step admits a group into the first minute of reachable space. Walking approaches at merges alternate priority. The stair release rate is modelled separately from the walking path through the upper court.

Sections have equal length within each path and are at most 30 m long, with at least four per path. Density divides the actual number present by section area. The queue reach is measured back from a barrier or destination to the furthest stopped walker. It can span gaps. Station zones use assumed shares of the entered area. Service queues and users receive 38% where present. Booking receives 17% at Laha and Nilakkal. The departure queue receives the remainder. The reported density is sensitive to these assumptions.

A heavy rain incident sets walking speed to 60% for the duration, locally or on all paths. A medical incident halves the gate rate. A blocked path stops crossing at the midpoint. A gate closure pauses new departures. Vehicle breakdowns delay the first available group on the selected connection. A shuttle fault also reduces fleet availability by one. These experimental settings are independent of official operating procedures.

The top-bar waiting count includes stationary travellers. It overlaps with in-transit counts. The chart separately identifies queues at stops. The counts CSV includes stationary walkers, delayed riders, total waiting, accumulated delay and local peak density. The population ledger counts every active person once, including all people in transit.

## Reference checks

The [December 2026 police briefing](https://sabarimala.kerala.gov.in/uploads/press/pdf_6b24d162126be5.07357756.pdf#page=2) reports an assisted estimate of 4,000–4,100 per hour. [Illiyas, Mani and Babu (2020), Table 4](https://www.researchgate.net/publication/348525529_Crowd_Management_-An_Application_to_Sabarimala_Mass_Gathering_Pilgrimage_India) reports maximum assisted and unassisted rates under different densities. The controlled test uses 12,000 people waiting, open access and ample receiving room. With the default population it produces 4,008 assisted releases in an hour and 2,626 unassisted. The unassisted mean of 43.8 per minute is below the historical range of 45–55. The simulator compares a sustained mean with reported maxima, so this is only a consistency check.

The calibration panel searches assisted ceilings from 64 through 80 per minute against the hourly midpoint. With default assumptions, 71 produces 4,065 releases. This in-sample fit leaves the default ceiling unchanged. Route geometry, flows elsewhere, incident effects and local density thresholds still need independent field data.

## Interpretation

One person can be waiting, receiving a service, travelling, or departed. Motor vehicles reserve arrival space. Walking queues can fill the approach all the way back to the previous gate. The arrival wave lasts 24 hours. The simulation continues until everyone exits or seven simulated days elapse. A permanently closed gate can keep people waiting. The main balance is checked every minute. The diagram compresses distances and shows the uphill and downhill sides of the same hub separately. For geographic reference select a station with a linked OpenStreetMap landmark.

The model uses discrete minutes, individual queue events and longitudinal movement within lanes. It omits local pedestrian contact, trip cancellation, route deviations and real-time crowd data assimilation. Its site views approximate buildings and landscape. Arrival distributions, age, fitness, the response to each officer, service capacities without a published source and other settings are experiment inputs. This is an early digital twin prototype. It requires field measurement, calibration, uncertainty analysis and independent validation before operational use. See **Sources & limits** inside the simulator for government route documents, field-study references and discrepancies in reported capacities.

## Source and checks

The self-contained web entry point is index.html at the root of the GitHub Pages package, or dist/index.html after a source build. Source files are under src. The browser needs no libraries. Run the following from the source directory using Python 3 and Node.js 20 or later.

```sh
python3 pack.py
node tests/simulation.cjs
node tests/route.cjs
node tests/relief.cjs
node tests/weather.cjs
node tests/flow.cjs
node tests/journey.cjs
node tests/analytics.cjs
node tests/analysis.cjs
node tests/analysis-interface.cjs
node tests/analysis-worker.cjs
node tests/experiments.cjs
node tests/experiment-package.cjs
node tests/planning.cjs
node tests/queue-data.cjs
node tests/live-data.cjs
node tests/live-mode.cjs
```

The analysis tests check reconstruction across midnight, branch isolation, staffing and fleet budgets, refuge balance, forecast cutoffs and worker messages. Set ANALYSIS_TRIALS=200 for a larger worker test. Set VERIFY_TRIALS=200 for a combined bounded search using the edited network, sensors and controller. The package checks run the shipped worker and validate the report output.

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

### Publishing district updates

Commit the workflow, collector tools, tests, sources, `pack.py` and rebuilt `dist/index.html` together. A GitHub token used to change a workflow must have permission to write workflows. The **Refresh public queue readings** workflow runs on relevant pushes to the default branch, on manual dispatch and on a five-minute schedule. GitHub can [delay scheduled runs](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule). Inspect the first run in [Actions](https://github.com/TechNeram/Sabarimala/actions). The final step prints the number of validated cards and history samples.

The read-only job uses Chrome and Playwright Core to read the public map’s visible cards. A basic summary serves as a fallback if the full map cannot be rendered. A second job validates the numbers, dates and allowed labels before writing `waits.json` and `history.json` to the independent `queue-readings` branch as the Actions bot. It needs repository contents write permission. If collection fails, the last data ages normally. The app never invents readings. The rolling JSON contains up to 24 hours of reports. Git history can retain earlier public versions.

### Local two-minute preview

For a single-user preview with Google Chrome and Node.js 20 or later, run the following from the source directory.

```sh
python3 pack.py
npm install --no-save --no-package-lock --ignore-scripts playwright-core@1.62.1
node tools/live-server.cjs
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/). The server shares one collection across tabs and checks the district page at most once every two minutes on demand. History stays in memory until you stop the server with Control-C. This option uses no GitHub credentials and does not publish anything.

## Model records

Version 0.9, 21 December 2026. Added queue diagnosis, virtual sensors, adaptive regulation, an editable route proposal, bounded checks with replay, historical wait comparisons and printable experiment reports.

Version 0.8, 21 December 2026. Added one-minute replay, synchronized scenario maps, constrained plan comparisons, seeded stress tests, emergency exercises and local forecasts with held-out errors. Live remains optional.

Version 0.7.1, 21 December 2026. Restored simulator autoplay on every load and moved Live to the top-right corner. The district clock and automatic data checks start only when the district view is opened.

Version 0.7, 21 December 2026. Added the IST clock, live route, timed control-room reports, scheduled darshan windows, automatic rainfall forecasts, transit figures, history download and local preview.

Version 0.6, 20 December 2026. Added local and hourly forecast rainfall, a dry comparison, shared 2D and 3D pilgrim positions, terrain loading, orbit and pan controls, and elevation profiles. Earlier settings without a weather profile still load.

Version 0.5, 20 December 2026. Added Malayalam controls and place search, arrival comparisons, WhatsApp previews, four historical days, separate district queue readings, experimental staffing trials and a compact mobile layout.

Version 0.4, 20 December 2026. Added personal journeys with individual age and walking pace, timed queues, local crowding and separate arrival, darshan and return estimates. The simulation disclaimer remains visible on small screens.

Version 0.3, 20 December 2026. Added individual movement across the route, finite queues, density by section, timed incidents, strategy trials and calibration checks. Earlier saved settings use the new default path dimensions.

Version 0.2, 20 December 2026. Added continuous route zoom, new forest checkpoints, daily schedules, release controls, the midday closure scenario and crowd forecasts. Saved version 0.1 settings load with the longer forest legs split at the new gates. Source report dates refer to the 2026–27 season unless marked historical. Place references © OpenStreetMap contributors, ODbL. The map backdrop and schematic geometry are original illustrations. See the linked official maps before interpreting the logical route.
