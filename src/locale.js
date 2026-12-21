// Preserve stable English keys in saved settings and CSVs. Translate labels
// as they are rendered. New dialogs use tr() for their complete sentences.
let language='en'
const tr=(english,ml)=>language==='ml'?ml:english
const malayalam={
 'Experiments':'പരീക്ഷണങ്ങൾ','Queue causes':'ക്യൂവിന്റെ കാരണം','Sensors':'സെൻസറുകൾ',
 'Regulation':'നിയന്ത്രണം','Map editor':'ഭൂപടം മാറ്റുക','Safety checks':'പരിധി പരിശോധിക്കുക',
 'Validation':'താരതമ്യ പരിശോധന','Reports':'റിപ്പോർട്ടുകൾ','Selected gate':'തിരഞ്ഞെടുത്ത ഗേറ്റ്',
 'All gates':'എല്ലാ ഗേറ്റുകളും','New path':'പുതിയ വഴി','Path gate':'പാതയിലെ ഗേറ്റ്','Holding area':'കാത്തിരിപ്പ് സ്ഥലം',
 'Selected area':'തിരഞ്ഞെടുത്ത ഭാഗം','All checkpoints':'എല്ലാ സ്ഥലങ്ങളും','Adaptive rules':'മാറുന്ന നിയന്ത്രണം',
 'Original rules':'ആദ്യ ക്രമീകരണം','Edited route':'മാറ്റിയ വഴി','Original route':'ആദ്യ വഴി','District · 24 hours':'ജില്ല · 24 മണിക്കൂർ',
 'Sampling':'വിവരങ്ങൾ ശേഖരിക്കുന്നു','Checking limits':'പരിധി പരിശോധിക്കുന്നു','Matching reports':'റിപ്പോർട്ടുകൾ പരിശോധിക്കുന്നു',
 'Regulating':'ഗേറ്റുകൾ നിയന്ത്രിക്കുന്നു','Tracing queues':'കാരണം അന്വേഷിക്കുന്നു','Testing cause':'കാരണം പരിശോധിക്കുന്നു',
 'Analysis':'വിശകലനം','Side by side':'താരതമ്യം','Optimize':'മെച്ചപ്പെടുത്തുക',
 'Stress test':'സമ്മർദ്ദപരീക്ഷണം','Emergencies':'അടിയന്തര സാഹചര്യങ്ങൾ','AI forecast':'എഐ പ്രവചനം',
 'Dispatch interval':'ബസ് ഇടവേള','Every minute':'ഓരോ മിനിറ്റിലും','Every 2 minutes':'2 മിനിറ്റിൽ ഒരിക്കൽ',
 'Every 3 minutes':'3 മിനിറ്റിൽ ഒരിക്കൽ','Every 5 minutes':'5 മിനിറ്റിൽ ഒരിക്കൽ',
 'Minimize total waiting':'ആകെ കാത്തിരിപ്പ് കുറയ്ക്കുക','Minimize crowding above 85%':'85% ന് മുകളിലെ തിരക്ക് കുറയ്ക്കുക',
 'Maximize darshan completions':'കൂടുതൽ പേർക്ക് ദർശനം','Evacuation to a refuge':'സുരക്ഷാ കേന്ദ്രത്തിലേക്ക് മാറ്റൽ',
 'Blocked walking path':'നടപ്പാതയിലെ തടസ്സം',
 'Recorded changes':'രേഖപ്പെടുത്തിയ മാറ്റങ്ങൾ',
 'Checking queues':'ക്യൂ പരിശോധിക്കുന്നു','Testing plans':'പദ്ധതികൾ പരീക്ഷിക്കുന്നു','Replaying':'വീണ്ടും പ്രവർത്തിപ്പിക്കുന്നു',
 'Stress testing':'പരീക്ഷിക്കുന്നു','Reviewing trial':'പരീക്ഷണം പരിശോധിക്കുന്നു','Simulating reference days':'മാതൃകാ ദിവസങ്ങൾ തയ്യാറാക്കുന്നു',
 'Sabarimala':'ശബരിമല','Simulation · Estimates only':'സിമുലേഷൻ · ഏകദേശ കണക്ക്',
 'Full route':'മുഴുവൻ വഴി','Map shortcuts':'ഭൂപടം','Compare':'താരതമ്യം','Sources & limits':'സ്രോതസ്സുകൾ',
 'Source':'സോഴ്സ്','code':'കോഡ്','Source code on GitHub (opens in a new tab)':'ഗിറ്റ്ഹബിലെ സോഴ്സ് കോഡ് പുതിയ ടാബിൽ തുറക്കുക',
 'Simulate my pilgrimage':'എന്റെ യാത്ര പരീക്ഷിക്കുക','History':'മുൻ കണക്കുകൾ','Queue updates':'ക്യൂ വിവരം','Staffing':'വിന്യാസം',
 'Set starting crowds':'ആരംഭത്തിലെ തിരക്ക്','Settings':'ക്രമീകരണം','Age & pace':'പ്രായം, വേഗം','Police':'പോലീസ്',
 'Facilities':'സൗകര്യങ്ങൾ','Transport':'ഗതാഗതം','Add people':'ആളെ ചേർക്കുക','Follow':'പിന്തുടരുക',
 'Timings':'സമയക്രമം','Forecast':'പ്രവചനം','Incidents':'സംഭവങ്ങൾ','Path queues':'വഴിയിലെ ക്യൂ','Crowd alerts':'തിരക്ക് മുന്നറിയിപ്പുകൾ',
 'Find a place…':'സ്ഥലം തിരയുക…','Find a place':'സ്ഥലം തിരയുക','Place':'സ്ഥലം','People now':'ഇപ്പോൾ ഉള്ളവർ',
 'Road & shuttle':'റോഡും ബസും','Uphill trail':'കയറ്റം','Temple precinct':'ക്ഷേത്രപരിസരം','Return route':'മടക്കവഴി',
 'Erumeli forest trail':'എരുമേലി കാനനപാത','Sathram forest trail':'സത്രം കാനനപാത',
 'Simulation preset':'സിമുലേഷൻ തിരഞ്ഞെടുക്കുക','Mandala · 80,000 arrivals':'മണ്ഡലകാലം · 80,000 പേർ',
 'Blocked trail · Marakkoottam':'വഴിത്തടസ്സം · മരക്കൂട്ടം','Midday closure · 12:45':'ഉച്ചയ്ക്ക് നട അടയ്ക്കൽ · 12:45',
 'Only 5,000 at Nilakkal':'നിലയ്ക്കലിൽ 5,000 പേർ മാത്രം','Quiet day · 36,000':'തിരക്ക് കുറവ് · 36,000',
 'Peak rush · 110,000':'കടുത്ത തിരക്ക് · 110,000','Rain · slower ascent':'മഴ · പതുക്കെയുള്ള കയറ്റം','Empty network':'ഒഴിഞ്ഞ വഴി',
 'Historical day…':'മുൻ ദിവസത്തെ തിരക്ക്…','Custom scenario':'സ്വന്തം ക്രമീകരണം',
 'In system':'ആകെ ഉള്ളവർ','In transit':'യാത്രയിൽ','Waiting':'കാത്തിരിപ്പ്','Darshan done':'ദർശനം കഴിഞ്ഞവർ',
 'Departed':'മടങ്ങിയവർ','Steps / min':'പടി കടന്നവർ / മി.','Labels':'പേരുകൾ','Pilgrims':'ആളുകൾ','Routes':'വഴികൾ',
 'Crowding':'തിരക്ക്','Ascent':'കയറ്റം','Return':'മടക്കം','Forest trails':'കാനനപാതകൾ','Shuttle & road':'ബസ്, റോഡ്',
 'Shield = officers assigned':'കവചം = പോലീസ് എണ്ണം','Route overlay hidden':'വഴികൾ മറച്ചിരിക്കുന്നു',
 'Stops show occupancy · red paths have stopped walkers':'സ്ഥലങ്ങളിലെ തിരക്ക് · ചുവന്ന വഴികളിൽ ആളുകൾ നിൽക്കുന്നു',
 'Scroll or pinch to zoom · Drag to pan':'വലുതാക്കാൻ സ്ക്രോൾ ചെയ്യുക അല്ലെങ്കിൽ രണ്ട് വിരലുകൾ അകത്തുക · നീക്കാൻ വലിക്കുക',
 'Start':'തുടങ്ങുക','Pause':'നിർത്തുക','Replay':'വീണ്ടും','Restart':'വീണ്ടും തുടങ്ങുക','Results':'ഫലങ്ങൾ','Run 24 h':'24 മണിക്കൂർ',
 'Zoom in':'വലുതാക്കുക','Zoom out':'ചെറുതാക്കുക','Fit full route':'മുഴുവൻ വഴിയും കാണുക','Map zoom':'ഭൂപട വലുപ്പം',
 'Route overview':'വഴിയുടെ രൂപരേഖ','Click or drag to move around the full route':'വഴിയിൽ നീങ്ങാൻ അമർത്തുകയോ വലിക്കുകയോ ചെയ്യുക',
 'Simulation playback speed':'സിമുലേഷൻ വേഗം','Centre on pilgrim':'തീർഥാടകനെ കാണുക','Stop following':'പിന്തുടരൽ നിർത്തുക',
 '15 sec/s':'15 സെ./സെ.','20 sec/s':'20 സെ./സെ.','1 min/s':'1 മി./സെ.','4 min/s':'4 മി./സെ.','15 min/s':'15 മി./സെ.','1 h/s':'1 മ./സെ.',
 '+1 min':'+1 മി.','+15 min':'+15 മി.','+1 hour':'+1 മ.',
 'Cancel':'റദ്ദാക്കുക','Close':'അടയ്ക്കുക','Close dialog':'ജാലകം അടയ്ക്കുക','Done':'ശരി','Change details':'വിവരങ്ങൾ മാറ്റുക',
 'Laha · approach':'ലാഹ · പ്രവേശനം','Laha':'ലാഹ','Nilakkal':'നിലയ്ക്കൽ','Chalakkayam':'ചാലക്കയം','Pamba':'പമ്പ',
 'Triveni · Ganapathy':'ത്രിവേണി · ഗണപതി','Triveni':'ത്രിവേണി','Neelimala':'നീലിമല','Appachimedu':'അപ്പാച്ചിമേട്',
 'Sabaripeedam':'ശബരിപീഠം','Marakkoottam':'മരക്കൂട്ടം','Saramkuthi':'ശരംകുത്തി','Valiya Nadapanthal':'വലിയ നടപ്പന്തൽ',
 'Nadapanthal':'നടപ്പന്തൽ','18 holy steps':'പതിനെട്ടാംപടി','18 steps':'പതിനെട്ടാംപടി','Sannidhanam':'സന്നിധാനം',
 'Malikappuram':'മാളികപ്പുറം','Prasadam counters':'പ്രസാദ കൗണ്ടറുകൾ','Chandranandan Road':'ചന്ദ്രാനന്ദൻ റോഡ്',
 'Chandranandan Rd':'ചന്ദ്രാനന്ദൻ റോഡ്','Swamy Ayyappan Road':'സ്വാമി അയ്യപ്പൻ റോഡ്','Swamy Ayyappan Rd':'സ്വാമി അയ്യപ്പൻ റോഡ്',
 'Pamba · return':'പമ്പ · മടക്കം','Pamba return':'പമ്പയിലേക്കുള്ള മടക്കം','Nilakkal · departure':'നിലയ്ക്കൽ · മടക്കം',
 'Departure':'പുറപ്പെടൽ','Erumeli':'എരുമേലി','Perur Thodu':'പേരൂർ തോട്','Koyikkakavu':'കോയിക്കക്കാവ്','Kaalaketti':'കാളകെട്ടി',
 'Azhutha':'അഴുത','Inchipparakota':'ഇഞ്ചിപ്പാറക്കോട്ട','Mukkuzhi':'മുക്കുഴി','Karimala':'കരിമല','Swamy Road · uphill':'സ്വാമി റോഡ് · കയറ്റം',
 'Alternative climb':'മറ്റൊരു കയറ്റം','Sathram':'സത്രം','Pulmedu':'പുല്ലുമേട്','Exited':'മടങ്ങി','Pamba River':'പമ്പാനദി',
 'Ayyappa Temple':'അയ്യപ്പ ക്ഷേത്രം','Triveni ghats':'ത്രിവേണി കടവ്','Return buses':'മടക്ക ബസുകൾ','Return flyover':'മടക്ക മേൽപ്പാലം',
 'Ganapathy Temple':'ഗണപതി ക്ഷേത്രം','Annadanam':'അന്നദാനം','Water':'വെള്ളം','Security':'സുരക്ഷ','Entry scans':'പ്രവേശന പരിശോധന',
 'Rest shelter':'വിശ്രമകേന്ദ്രം','First aid':'പ്രഥമശുശ്രൂഷ','KSRTC buses':'കെഎസ്ആർടിസി ബസുകൾ','Parking':'പാർക്കിങ്','Spot booking':'സ്പോട്ട് ബുക്കിങ്',
 'Toilets':'ശൗചാലയങ്ങൾ','Meal hall':'ഭക്ഷണശാല','Drinking water':'കുടിവെള്ളം','Medical care':'ചികിത്സ','Rest shelters':'വിശ്രമകേന്ദ്രങ്ങൾ',
 'Bathing ghats':'സ്നാനഘട്ടങ്ങൾ','Entry & booking':'പ്രവേശനവും ബുക്കിങ്ങും','Ticket check':'ടിക്കറ്റ് പരിശോധന',
 'Security check':'സുരക്ഷാ പരിശോധന','Darshan':'ദർശനം','Prasadam':'പ്രസാദം',
 'Common starting places':'പ്രധാന ആരംഭസ്ഥലങ്ങൾ','Uphill trail and temple':'കയറ്റവും ക്ഷേത്രവും','Forest checkpoints':'കാനനപാതയിലെ പരിശോധനാകേന്ദ്രങ്ങൾ',
 'Starting location':'യാത്ര തുടങ്ങുന്ന സ്ഥലം','Arrival time (IST)':'എത്തുന്ന സമയം (IST)','Age (years)':'പ്രായം (വർഷം)',
 'Walking speed':'നടത്തത്തിന്റെ വേഗം','Slower':'പതുക്കെ','Typical':'സാധാരണ','Faster':'വേഗത്തിൽ','Nilakkal return':'നിലയ്ക്കലിലേക്ക് മടക്കം',
 'Children · 0–12':'കുട്ടികൾ · 0–12','Ages 13–44':'പ്രായം 13–44','Ages 45–59':'പ്രായം 45–59','Ages 60+':'പ്രായം 60+',
 'Enter your age in years.':'പ്രായം വർഷത്തിൽ നൽകുക.','Choose the next arrival time.':'എത്തുന്ന സമയം തിരഞ്ഞെടുക്കുക.',
 'Compare up to four arrivals':'നാല് സമയം വരെ താരതമ്യം ചെയ്യാം','30 min apart':'30 മിനിറ്റ് ഇടവേള','1 hour apart':'ഒരു മണിക്കൂർ ഇടവേള',
 '2 hours apart':'രണ്ട് മണിക്കൂർ ഇടവേള','Compare times':'സമയം താരതമ്യം ചെയ്യുക','Run my journey':'യാത്ര തുടങ്ങുക',
 'You join as one booked pilgrim. All routes return through Pamba to Nilakkal. The main simulation stays paused. New crowds enter only during the scenario’s first 24 hours.':'ബുക്കിങ് ഉള്ള ഒരു തീർഥാടകനായാണ് യാത്ര. എല്ലാ വഴികളിലും പമ്പ വഴി നിലയ്ക്കലിലേക്ക് മടക്കം. ഈ സമയത്ത് പ്രധാന സിമുലേഷൻ നിർത്തിവയ്ക്കും. ആദ്യ 24 മണിക്കൂറിൽ മാത്രമാണ് പുതിയ ആളുകൾ എത്തുക.',
 'Simulation only · No live crowd data. These estimates depend on the scenario and have not been validated for real travel.':'സിമുലേഷൻ മാത്രം. തത്സമയ തിരക്ക് വിവരങ്ങൾ ഉപയോഗിക്കുന്നില്ല. യഥാർഥ യാത്രയ്ക്കായി ഈ കണക്കുകൾ സ്ഥിരീകരിച്ചിട്ടില്ല.',
 'Simulating your pilgrimage':'യാത്ര കണക്കാക്കുന്നു','Simulating journey':'യാത്ര കണക്കാക്കുന്നു','Preparing the crowd…':'ആളുകളെ ഒരുക്കുന്നു…',
 'Advancing to your arrival…':'നിങ്ങൾ എത്തുന്ന സമയത്തേക്ക് നീങ്ങുന്നു…','Cancel calculation':'കണക്കുകൂട്ടൽ നിർത്തുക',
 'Your simulated journey':'നിങ്ങളുടെ സിമുലേഷൻ ഫലം','Moving':'യാത്രയിൽ','Queues':'ക്യൂവിൽ','Stopped in transit':'വഴിയിലെ തടസ്സം',
 'Services & rest':'സേവനവും വിശ്രമവും','Total journey':'ആകെ യാത്രാസമയം','Time simulated':'കണക്കാക്കിയ സമയം','Reach Sannidhanam':'സന്നിധാനത്ത് എത്തുന്നത്',
 'Darshan starts':'ദർശനം തുടങ്ങുന്നത്','Return to Pamba':'പമ്പയിൽ തിരിച്ചെത്തുന്നത്','Return to Nilakkal':'നിലയ്ക്കലിൽ തിരിച്ചെത്തുന്നത്',
 'Not reached':'എത്തിയിട്ടില്ല','In progress':'തുടരുന്നു','Arrival':'വരവ്','Arrive':'എത്തുന്നത്','Stop':'സ്ഥലം','Queue wait':'ക്യൂ സമയം','Peak load':'പരമാവധി തിരക്ക്',
 'To Sannidhanam':'സന്നിധാനത്തേക്ക്','Expand all':'എല്ലാം തുറക്കുക','Collapse all':'എല്ലാം ചുരുക്കുക','Return journey':'മടക്കയാത്ര',
 'Queue':'ക്യൂ','Joined':'ചേർന്നത്','Wait':'കാത്തിരിപ്പ്','Service':'സേവനം','Space to enter':'പ്രവേശിക്കാൻ ഇടം',
 'Approach gate':'പ്രവേശന കവാടം','Shuttle boarding':'ബസിൽ കയറൽ','Shuttle release':'ബസ് പുറപ്പെടൽ','Uphill release':'കയറ്റത്തിലേക്ക് പ്രവേശനം',
 'Bridge approach':'പാലത്തിലേക്കുള്ള പ്രവേശനം','Waiting bay release':'കാത്തിരിപ്പ് കേന്ദ്രത്തിൽ നിന്ന് പുറപ്പെടൽ','Release to the steps':'പടിയിലേക്ക് പ്രവേശനം',
 'Assisted climb':'സഹായത്തോടെ കയറ്റം','Temple exit':'ക്ഷേത്രത്തിൽ നിന്ന് പുറത്ത്','Return shuttle':'മടക്ക ബസ്','Departure gate':'പുറപ്പെടുന്ന കവാടം',
 'Departure queue':'പുറപ്പെടാനുള്ള ക്യൂ','Journey incomplete':'യാത്ര പൂർത്തിയായില്ല',
 'Select a stop for each queue and the next stretch. Peak load is the highest share of that stop’s capacity used during your visit.':'ഓരോ സ്ഥലവും അമർത്തിയാൽ ക്യൂവും അടുത്ത വഴിയും കാണാം. നിങ്ങൾ അവിടെ ഉണ്ടായിരുന്ന സമയത്തെ ഏറ്റവും ഉയർന്ന തിരക്കാണ് കാണിക്കുന്നത്.',
 'This trip extends beyond the scenario’s first 24 hours. No new arrivals are generated after that point.':'യാത്ര ആദ്യ 24 മണിക്കൂറിനപ്പുറം നീളുന്നു. അതിന് ശേഷം പുതിയ ആളുകൾ എത്തില്ല.',
 'All places':'എല്ലാ സ്ഥലങ്ങളും','Zoom here':'വലുതാക്കുക','Edit place':'മാറ്റുക','Follow a pilgrim':'തീർഥാടകനെ പിന്തുടരുക',
 'Approximate landmark':'ഏകദേശ സ്ഥലം','Current state':'നിലവിലെ സ്ഥിതി','Count':'എണ്ണം','Currently here':'ഇവിടെ ഉള്ളവർ','In service':'സേവനം ലഭിക്കുന്നവർ',
 'Travelling here':'ഇങ്ങോട്ട് വരുന്നവർ','Left in last minute':'കഴിഞ്ഞ മിനിറ്റിൽ പോയവർ','Total passed':'കടന്നുപോയവർ','Waiting area':'കാത്തിരിപ്പ് സ്ഥലം',
 'Average density':'ശരാശരി സാന്ദ്രത','Simulated officers':'പോലീസുകാരുടെ എണ്ണം','Parking used':'ഉപയോഗിച്ച പാർക്കിങ്','Spot booking queue':'സ്പോട്ട് ബുക്കിങ് ക്യൂ',
 'Spot bookings today':'ഇന്നത്തെ സ്പോട്ട് ബുക്കിങ്','Awaiting virtual slot':'വെർച്വൽ സ്ലോട്ടിനായി കാത്തിരിപ്പ്','Assisted maximum':'സഹായത്തോടെ പരമാവധി',
 'Staffed ceiling':'നിലവിലെ പരമാവധി','Busy':'തിരക്കിൽ','Now':'ഇപ്പോൾ','Local crowding':'പ്രാദേശിക തിരക്ക്','Area':'പ്രദേശം','People':'ആളുകൾ',
 'Per m²':'ഒരു മീ² ൽ','View path':'വഴി കാണുക','Areas and distances are scenario assumptions.':'വിസ്തീർണവും ദൂരവും മാതൃകയിലെ അനുമാനങ്ങളാണ്.',
 'End of the return journey.':'മടക്കയാത്ര അവസാനിക്കുന്നു.','Hold 15 min':'15 മിനിറ്റ് തടയുക','End hold':'തടസ്സം നീക്കുക','Departures · IST':'പുറപ്പെടൽ · IST',
 'Nilakkal spot booking':'നിലയ്ക്കൽ സ്പോട്ട് ബുക്കിങ്','Darshan service':'ദർശന സമയം','Annadanam at Sannidhanam':'സന്നിധാനത്തെ അന്നദാനം',
 'All day':'ദിവസം മുഴുവൻ','Open':'തുറന്നു','Closed':'അടച്ചു','Unrestricted':'നിയന്ത്രണമില്ല','Service window':'സേവന സമയം',
 'Virtual admission and parking':'വെർച്വൽ പ്രവേശനവും പാർക്കിങ്ങും','Spot booking, entry checks and bus boarding':'സ്പോട്ട് ബുക്കിങ്, പ്രവേശന പരിശോധന, ബസ് കയറ്റം',
 'Ticket verification lanes':'ടിക്കറ്റ് പരിശോധനാ വരികൾ','Holding lanes and phased release':'കാത്തിരിപ്പും ഘട്ടം ഘട്ടമായ പ്രവേശനവും','Bathing and bridge approach':'കുളിയും പാലത്തിലേക്ക് പ്രവേശനവും',
 'Regulated approach to the queue complex':'ക്യൂ സമുച്ചയത്തിലേക്ക് നിയന്ത്രിത പ്രവേശനം','Waiting bays and release gates':'കാത്തിരിപ്പ് കേന്ദ്രങ്ങളും കവാടങ്ങളും',
 'Barricaded lanes and security checks':'ബാരിക്കേഡ് വരികളും സുരക്ഷാ പരിശോധനയും','Assisted climb in narrow lines':'ഇടുങ്ങിയ വരികളിൽ സഹായത്തോടെ കയറ്റം',
 'Darshan queue':'ദർശന ക്യൂ','Meal and service queues':'ഭക്ഷണ, സേവന ക്യൂകൾ','Return bus boarding':'മടക്ക ബസിൽ കയറൽ','Departures':'പുറപ്പെടൽ',
 'One-way return flyover':'മടക്ക മേൽപ്പാലം','Forest entry gate':'കാനനപാത പ്രവേശനം','Forest checkpoint':'വന പരിശോധനാകേന്ദ്രം','Timed trail entry':'സമയക്രമം അനുസരിച്ചുള്ള പ്രവേശനം',
 'Trail and service queues':'വഴിയിലെയും സേവനങ്ങളിലെയും ക്യൂകൾ',
 'Look ahead':'മുൻകൂട്ടി പരിശോധിക്കുക','Watch at %':'ശ്രദ്ധിക്കുക %','High at %':'ഉയർന്ന തിരക്ക് %','15 minutes':'15 മിനിറ്റ്','30 minutes':'30 മിനിറ്റ്','1 hour':'1 മണിക്കൂർ','2 hours':'2 മണിക്കൂർ',
 'Update':'പുതുക്കുക','Below watch threshold':'ശ്രദ്ധാ പരിധിക്ക് താഴെ','Export forecast':'പ്രവചനം സേവ് ചെയ്യുക','Run finished':'സിമുലേഷൻ അവസാനിച്ചു',
 'The high threshold must exceed the watch threshold.':'ഉയർന്ന തിരക്കിന്റെ പരിധി ശ്രദ്ധാ പരിധിയെക്കാൾ കൂടുതലായിരിക്കണം.',
 'Simulated occupancy against each place’s holding limit. The forecast runs the current scenario forward without changing it. Dashed lines mark the high threshold.':'ഓരോ സ്ഥലത്തെയും ശേഷിയുമായി സിമുലേഷനിലെ തിരക്ക് താരതമ്യം ചെയ്യുന്നു. പ്രധാന സിമുലേഷനിൽ മാറ്റമില്ല. ഉയർന്ന തിരക്കിന്റെ പരിധി വരകളായി കാണിച്ചിരിക്കുന്നു.',
 'Additional flags cover five consecutive minutes with no departures, five minutes with walkers stopped on a path, or a zone reaching its assumed share of the holding limit. These experimental flags have no validated safety interpretation. Times are IST.':'അഞ്ച് മിനിറ്റ് പുറപ്പെടൽ ഇല്ലാതിരുന്നാലോ വഴിയിൽ ആളുകൾ തടയപ്പെട്ടാലോ ഒരു ഭാഗം അതിന്റെ പരിധിയിൽ എത്തിയാലോ അറിയിക്കും. ഇവ പരീക്ഷണ സൂചനകൾ മാത്രമാണ്. സുരക്ഷ തീരുമാനിക്കാൻ ഉപയോഗിക്കരുത്. സമയം IST ആണ്.',
 'Starting crowds':'ആരംഭത്തിലെ ആളുകൾ','Arrivals':'വരവ്','Walking paths':'നടപ്പാതകൾ','Place settings':'സ്ഥല ക്രമീകരണം',
 'Configure scenario':'സിമുലേഷൻ ക്രമീകരണം','Save settings':'സേവ് ചെയ്യുക','Load':'ലോഡ് ചെയ്യുക','Apply now':'ഇപ്പോൾ മാറ്റുക','Apply & restart':'മാറ്റി വീണ്ടും തുടങ്ങുക',
 'Clear all places':'എല്ലാ സ്ഥലവും ഒഴിപ്പിക്കുക','New arrivals over 24 hours':'24 മണിക്കൂറിൽ എത്തുന്നവർ','Starting group at Nilakkal':'നിലയ്ക്കലിലെ ആദ്യ സംഘം',
 'Include parked vehicles':'പാർക്ക് ചെയ്ത വാഹനങ്ങൾ ഉൾപ്പെടെ','No parked vehicles':'വാഹനങ്ങളില്ല','Holding limit':'പരമാവധി ആളുകൾ',
 'New arrivals in 24 h':'24 മണിക്കൂറിലെ വരവ്','Hourly pattern':'മണിക്കൂർ തിരിച്ചുള്ള വരവ്','Morning and evening':'രാവിലെയും വൈകീട്ടും',
 'Evenly spaced':'തുല്യ ഇടവേള','Morning surge':'രാവിലെ തിരക്ക്','Start time · IST':'തുടങ്ങുന്ന സമയം · IST','Random seed':'റാൻഡം സീഡ്',
 'Arrival routes':'വരുന്ന വഴികൾ','Erumeli trail %':'എരുമേലി വഴി %','Sathram trail %':'സത്രം വഴി %','Pamba via Swamy Rd %':'പമ്പയിൽ നിന്ന് സ്വാമി റോഡ് വഴി %',
 'Road admission and scheduled openings':'റോഡ് പ്രവേശനവും സമയക്രമവും','Virtual slots per day':'ദിവസത്തെ വെർച്വൽ സ്ലോട്ടുകൾ','Spot slots per day':'ദിവസത്തെ സ്പോട്ട് സ്ലോട്ടുകൾ',
 'Spot demand %':'സ്പോട്ട് ആവശ്യക്കാർ %','Temple gate':'ക്ഷേത്ര കവാടം','Forest entry':'വനപ്രവേശനം','Timed access':'സമയ നിയന്ത്രണം','Sathram closes':'സത്രം അടയ്ക്കുന്നത്',
 'Open all day':'എല്ലാ സമയത്തും തുറക്കും','03–13 and 15–23':'03–13, 15–23','Spot bookings per minute':'മിനിറ്റിലെ സ്പോട്ട് ബുക്കിങ്',
 'Place or service':'സ്ഥലം അല്ലെങ്കിൽ സേവനം','Daily windows':'ദിവസേനയുള്ള സമയം','Release / hold':'വിടുക / തടയുക','No timed limit':'സമയപരിധിയില്ല',
 'From':'നിന്ന്','To':'വരെ','Metres':'മീറ്റർ','Lines':'വരികൾ','Base min':'സമയം (മി.)','Group':'വിഭാഗം','Share %':'അനുപാതം %',
 'Walking speed %':'നടത്ത വേഗം %','Individual variation ± %':'വ്യക്തിഗത വ്യത്യാസം ± %','Overall walking speed %':'ആകെ നടത്ത വേഗം %',
 'Slowdown on steps %':'പടിയിലെ വേഗക്കുറവ് %','Assisted limit / min':'സഹായത്തോടെ / മി.','Unassisted limit / min':'സഹായമില്ലാതെ / മി.',
 'Full assistance team':'മുഴുവൻ സഹായസംഘം','Staffing trials':'വിന്യാസ പരീക്ഷണം','Officers available':'ലഭ്യമായ പോലീസ്','Gate loss unstaffed %':'പോലീസില്ലെങ്കിൽ നിരക്കിലെ കുറവ് %',
 'Full team at steps':'പടിയിലെ പൂർണസംഘം','Unassisted steps / min':'സഹായമില്ലാതെ പടി / മി.','Unassign all':'വിന്യാസം ഒഴിവാക്കുക',
 'Location':'സ്ഥലം','Officers':'പോലീസ്','Full flow / min':'മുഴുവൻ ആളുകൾ / മി.','Staffed / min':'നിലവിൽ / മി.',
 'Shuttle buses':'ബസുകൾ','Passengers per bus':'ഒരു ബസിലെ യാത്രക്കാർ','Round-trip layover · min':'ഇടവേള · മിനിറ്റ്','To Chalakkayam · min':'ചാലക്കയം വരെ · മിനിറ്റ്',
 'Then to Pamba · min':'തുടർന്ന് പമ്പ വരെ · മിനിറ്റ്','Return ride · min':'മടക്കം · മിനിറ്റ്','Parking at Nilakkal':'നിലയ്ക്കൽ പാർക്കിങ്','Vehicle spaces':'വാഹനങ്ങൾക്ക് ഇടം',
 'Groups driving %':'വാഹനത്തിൽ വരുന്നവർ %','People per vehicle':'ഒരു വാഹനത്തിലെ ആളുകൾ','Facility type':'സൗകര്യത്തിന്റെ ഇനം','Minutes per service':'സേവന സമയം (മിനിറ്റ്)',
 'Share seeking service %':'സേവനം തേടുന്നവർ %','Site':'സ്ഥലം','Capacity':'ശേഷി','In use now':'ഉപയോഗത്തിൽ','Waiting now':'കാത്തിരിക്കുന്നവർ',
 'Starting people':'ആരംഭത്തിലെ ആളുകൾ','Area · m²':'വിസ്തീർണം · മീ²','Release limit / min':'പുറപ്പെടൽ പരിധി / മി.','Release · min':'കടത്തിവിടുക · മി.',
 'Hold · min':'തടയുക · മി.','Facility':'സൗകര്യം','Units':'യൂണിറ്റുകൾ','Queue now':'നിലവിലെ ക്യൂ','Export counts':'എണ്ണം സേവ് ചെയ്യുക','Facility CSV':'സൗകര്യങ്ങൾ CSV',
 'Follow pilgrim':'തീർഥാടകനെ പിന്തുടരുക','Compare strategies':'രീതികൾ താരതമ്യം ചെയ്യുക','Calibration checks':'മാതൃക പരിശോധിക്കുക',
 'Journey over time':'സമയമനുസരിച്ചുള്ള യാത്ര','Measure':'അളവ്','Result':'ഫലം','Peak waiting · all stops':'എല്ലാ സ്ഥലങ്ങളിലെയും പരമാവധി കാത്തിരിപ്പ്',
 'Largest single queue':'ഏറ്റവും വലിയ ക്യൂ','Peak stopped on paths':'വഴിയിൽ തടസ്സപ്പെട്ടവർ പരമാവധി','Waiting · all people':'ആകെ കാത്തിരിപ്പ്',
 'Highest local density':'കൂടിയ സാന്ദ്രത','New darshans':'പുതിയ ദർശനങ്ങൾ','Peak vehicles parked':'പരമാവധി വാഹനങ്ങൾ','Mean journey · departed':'ശരാശരി യാത്രാസമയം',
 'Mean wait · departed':'ശരാശരി കാത്തിരിപ്പ്','Unused arrival demand':'ഇനിയും എത്താനുള്ളവർ','Journey by age':'പ്രായമനുസരിച്ചുള്ള യാത്ര','Entered':'എത്തിയവർ',
 'Climbed':'കയറിയവർ','Mean time':'ശരാശരി സമയം','Mean wait':'ശരാശരി കാത്തിരിപ്പ്','Compare five strategies':'അഞ്ച് രീതികൾ താരതമ്യം ചെയ്യുക',
 'Compare scenarios':'സാഹചര്യങ്ങൾ താരതമ്യം ചെയ്യുക','Custom A/B test':'സ്വന്തം A/B പരീക്ഷണം','Run comparison':'താരതമ്യം തുടങ്ങുക',
 'Current rules':'നിലവിലെ രീതി','Meter busy approaches':'പ്രവേശനം നിയന്ത്രിക്കുക','Add 20% more buses':'ബസുകൾ 20% കൂട്ടുക',
 'Add 25% more service units':'സൗകര്യങ്ങൾ 25% കൂട്ടുക','Combine all three':'മൂന്നും ഒരുമിച്ച്','Compare over':'പരീക്ഷണ സമയം',
 'Next hour':'അടുത്ത മണിക്കൂർ','Next 3 hours':'അടുത്ത 3 മണിക്കൂർ','Next 6 hours':'അടുത്ത 6 മണിക്കൂർ','Next 24 hours':'അടുത്ത 24 മണിക്കൂർ',
 'Run five trials':'അഞ്ച് പരീക്ഷണങ്ങൾ നടത്തുക','Advance 15 min':'15 മിനിറ്റ് മുന്നോട്ട്','Show on map':'ഭൂപടത്തിൽ കാണുക','Add people now':'ഇപ്പോൾ ആളെ ചേർക്കുക',
 'Additional people':'അധിക ആളുകൾ','Heavy rain':'കനത്ത മഴ','Medical emergency':'ചികിത്സാ അടിയന്തരാവസ്ഥ','Blocked path':'വഴിത്തടസ്സം',
 'Vehicle breakdown':'വാഹന തകരാർ','Gate closure':'കവാടം അടയ്ക്കൽ','All walking paths':'എല്ലാ നടപ്പാതകളും','Event':'സംഭവം','Where':'സ്ഥലം',
 'Starts':'തുടക്കം','Ends':'അവസാനം','Status':'സ്ഥിതി','Cancelled':'റദ്ദാക്കി','Ended':'അവസാനിച്ചു','Active':'തുടരുന്നു','End':'അവസാനിപ്പിക്കുക',
 'New incident':'പുതിയ സംഭവം','Type':'ഇനം','Start in · min':'തുടങ്ങാൻ · മിനിറ്റ്','Duration · min':'ദൈർഘ്യം · മിനിറ്റ്','Add incident':'സംഭവം ചേർക്കുക',
 'Export sections':'ഭാഗങ്ങൾ സേവ് ചെയ്യുക','Incident closure':'സംഭവം മൂലം അടച്ചു','Manual hold':'താൽക്കാലികമായി തടഞ്ഞു',
 'Closed by schedule':'സമയക്രമം പ്രകാരം അടച്ചു','Phased hold':'ഘട്ടം ഘട്ടമായി തടഞ്ഞു','Release limit set to zero':'പുറപ്പെടൽ പരിധി പൂജ്യം',
 'Spot booking closed':'സ്പോട്ട് ബുക്കിങ് അടച്ചു','Spot quota used':'സ്പോട്ട് ക്വാട്ട തീർന്നു','Virtual quota used':'വെർച്വൽ ക്വാട്ട തീർന്നു',
 'Darshan closed':'ദർശനം അവസാനിച്ചു','Meal break':'ഭക്ഷണ ഇടവേള','No field counts entered.':'നേരിട്ട് നിരീക്ഷിച്ച കണക്കുകൾ നൽകിയിട്ടില്ല.',
 'Enter the people already at each stop. To follow just these people, leave new arrivals at zero. People seeded after darshan travel home without repeating it.':'ഓരോ സ്ഥലത്തുമുള്ള ആളുകളുടെ എണ്ണം നൽകുക. അവരെ മാത്രം പിന്തുടരാൻ പുതിയ വരവ് പൂജ്യമാക്കുക. ദർശനം കഴിഞ്ഞവരെ മടക്കയാത്രയിൽ ഉൾപ്പെടുത്തും.',
 'The arrival stream lasts 24 hours. The model then continues until everyone leaves or seven days elapse. Starting counts are separate.':'ആദ്യ 24 മണിക്കൂറിൽ പുതിയ ആളുകൾ എത്തും. എല്ലാവരും മടങ്ങുന്നതുവരെയോ ഏഴ് ദിവസം വരെയോ സിമുലേഷൻ തുടരും. തുടക്കത്തിലെ ആളുകൾ വേറെയാണ്.',
 'Remaining arrivals use the Laha approach and Nilakkal buses. Swamy Road uphill is a hypothetical alternative. The peak-season default uses it for the return.':'മറ്റുള്ളവർ ലാഹ വഴി നിലയ്ക്കലിലെ ബസിൽ എത്തും. സ്വാമി റോഡ് വഴിയുള്ള കയറ്റം പരീക്ഷണത്തിനുള്ളതാണ്. സാധാരണ ഇത് മടക്കത്തിനാണ്.',
 'Nilakkal spot booking and virtual admission quotas reset at midnight IST. Excess demand waits for the next day. A closed quota can leave people indefinitely. Forest arrivals are treated as prebooked.':'നിലയ്ക്കൽ സ്പോട്ട്, വെർച്വൽ ക്വാട്ടകൾ അർധരാത്രിയിൽ പുതുക്കും. അധികം വരുന്നവർ അടുത്ത ദിവസം വരെ കാത്തിരിക്കും. ക്വാട്ട പൂജ്യമെങ്കിൽ കാത്തിരിപ്പ് തുടരും. വനത്തിലൂടെ വരുന്നവർ മുൻകൂട്ടി ബുക്ക് ചെയ്തവരായി കരുതുന്നു.',
 'Allocate the on-duty assistance team across stops. These are hypothetical assignments. A team at the steps helps people climb. At other stops officers help organize releases. Reports do not establish an effect per officer.':'ഇത് സാങ്കൽപ്പിക വിന്യാസമാണ്. പടിയിൽ കയറാൻ സഹായിക്കുകയും മറ്റ് സ്ഥലങ്ങളിൽ ആളുകളെ കടത്തിവിടുന്നത് നിയന്ത്രിക്കുകയും ചെയ്യുന്ന പോലീസുകാരുടെ എണ്ണം നൽകാം. ഓരോ പോലീസുകാരന്റെയും യഥാർഥ സ്വാധീനം അളന്നിട്ടില്ല.',
 'Daily hours in IST. A gate controls departures. A service window controls new service starts. People already in transit or being served finish normally.':'സമയം IST ആണ്. കവാടത്തിൽ നിന്ന് പുറപ്പെടലും സേവനം തുടങ്ങലുമാണ് നിയന്ത്രിക്കുന്നത്. ആരംഭിച്ച യാത്രയും സേവനവും തുടരാം.',
 'Leave a field blank for the displayed default. Enter 07:00-12:00, 14:00-19:00 for two windows, 22:00-04:00 for overnight, “all” or “closed”. Unrestricted means there is no cutoff in this scenario.':'സാധാരണ സമയത്തിന് കളം ഒഴിച്ചിടുക. രണ്ട് സമയങ്ങൾക്ക് 07:00-12:00, 14:00-19:00 എന്നും രാത്രി മുഴുവൻ 22:00-04:00 എന്നും നൽകുക. എപ്പോഴും തുറക്കാൻ “all”, അടയ്ക്കാൻ “closed” ഉപയോഗിക്കുക.',
 'The speed percentages are relative to an adult reference pace. They are editable examples. Individual variation, fatigue, congestion and rest modify each journey.':'മുതിർന്ന ഒരാളുടെ വേഗം അടിസ്ഥാനമാക്കിയുള്ള ശതമാനങ്ങളാണിവ. ക്ഷീണം, തിരക്ക്, വിശ്രമം, വ്യക്തിഗത വ്യത്യാസം എന്നിവ യാത്രയെ ബാധിക്കും.',
 'A finite bus fleet serves both directions. The 43-minute outbound journey is split at the Chalakkayam checkpoint. Inspection waits are additional.':'ഒരേ ബസുകളാണ് ഇരു ദിശയിലും ഓടുന്നത്. 43 മിനിറ്റുള്ള യാത്ര ചാലക്കയത്ത് രണ്ടായി തിരിക്കുന്നു. പരിശോധനയ്ക്ക് കാത്തിരിപ്പ് അധികമാണ്.',
 'All entered pilgrims have departed.':'എല്ലാവരും മടങ്ങി.','Seven-day horizon reached. Check the remaining queues.':'ഏഴ് ദിവസം പൂർത്തിയായി. ബാക്കിയുള്ള ക്യൂ പരിശോധിക്കുക.'
}
const mlPhrases={
 "Defaults use the 2026–27 Mandala season. Forest times refer to entry checkpoints. Darshan follows the temple gate unless overridden. Refer to Sources & limits for timing references and assumptions.":"സാധാരണ സമയം 2026–27 മണ്ഡലകാലത്തേതാണ്. വനപാതയിലെ സമയം പ്രവേശന കവാടത്തിനുള്ളതാണ്. വേറെ സമയം നൽകാത്തപ്പോൾ ദർശനത്തിന് ക്ഷേത്ര കവാടത്തിന്റെ സമയം ബാധകമാണ്. അവലംബങ്ങൾക്ക് സ്രോതസ്സുകൾ നോക്കുക.",
 "At the steps slower walkers consume more of each minute’s capacity. A full team halves the extra effort in this model. Set slowdown to zero to test a fixed rate.":"ഈ മാതൃകയിൽ സാവധാനം നടക്കുന്നവർക്ക് പടിയിൽ കൂടുതൽ സമയം വേണ്ടിവരും. മുഴുവൻ സഹായസംഘവും ഉണ്ടെങ്കിൽ അധിക സമയം പകുതിയാകും. നിശ്ചിത നിരക്ക് പരീക്ഷിക്കാൻ വേഗക്കുറവ് പൂജ്യമാക്കുക.",
 "Edit the walking distance and number of parallel lines on each route. Every line uses 0.8 m of width and 0.75 m between walkers in dry conditions. These test values include the approaches to each gate. New dimensions require a restart.":"ഓരോ വഴിയുടെയും ദൂരവും വരികളുടെ എണ്ണവും മാറ്റാം. ഒരു വരിക്ക് 0.8 മീറ്റർ വീതിയും മഴയില്ലാത്തപ്പോൾ ആളുകൾക്കിടയിൽ 0.75 മീറ്റർ അകലവും കണക്കാക്കുന്നു. കവാടത്തിലേക്കുള്ള വഴിയും ഇതിൽ ഉൾപ്പെടും. മാറ്റിയാൽ സിമുലേഷൻ വീണ്ടും തുടങ്ങണം.",
 "The line from the steps to Sannidhanam includes the upper court. The stair gate has a separate throughput setting. To test the optional uphill route, set a share in Arrivals.":"പടി മുതൽ സന്നിധാനം വരെയുള്ള ദൂരത്തിൽ മുകളിലെ മുറ്റവും ഉൾപ്പെടും. പടിയിലെ നിരക്ക് പ്രത്യേകം ക്രമീകരിക്കാം. മറ്റൊരു കയറ്റം പരീക്ഷിക്കാൻ വരവ് വിഭാഗത്തിൽ അതിന്റെ വിഹിതം നൽകുക.",
 "Spaces are reserved on release from the road. New groups wait if parking is full. A space is freed when its last passenger departs. Existing groups at Nilakkal can be seeded with cars up to the parking limit. Other initial groups arrive without vehicles.":"വാഹനം പുറപ്പെടുമ്പോൾ പാർക്കിങ്ങിന് ഇടം മാറ്റിവയ്ക്കും. സ്ഥലം നിറഞ്ഞാൽ പുതിയ സംഘം കാത്തിരിക്കും. അവസാന യാത്രക്കാരനും മടങ്ങുമ്പോൾ ആ സ്ഥലം ലഭ്യമാകും. നിലയ്ക്കലിലെ ആദ്യ സംഘത്തിന് മാത്രമേ പാർക്കിങ് പരിധി വരെ വാഹനങ്ങൾ ചേർക്കാനാകൂ.",
 "Service chances are modified for short water and toilet stops, age-related pace, fatigue and meal times. Sannidhanam’s 1,125 toilets are split between the queue hall and the wider precinct near Malikappuram.":"വെള്ളം, ശൗചാലയം, പ്രായം, ക്ഷീണം, ഭക്ഷണ സമയം എന്നിവയ്ക്കനുസരിച്ച് സേവനത്തിന്റെ ആവശ്യം മാറും. സന്നിധാനത്തെ 1,125 ശൗചാലയങ്ങൾ ക്യൂ ഹാളിനും മാളികപ്പുറത്തിനടുത്തുള്ള പരിസരത്തിനുമായി വിഭജിച്ചിരിക്കുന്നു.",
 "Use Timings for daily hours. A zero hold keeps releases continuous while open.":"ദിവസേനയുള്ള സമയം സമയക്രമത്തിൽ നൽകാം. തടയുന്ന സമയം പൂജ്യമാക്കിയാൽ തുറന്ന സമയത്ത് തുടർച്ചയായി കടത്തിവിടും.",
 "Motor passengers reserve arrival space. Walkers wait on the approach when the destination fills, until the queue reaches the previous gate. The area and holding limit are modelling assumptions.":"വാഹന യാത്രക്കാർക്കായി ലക്ഷ്യസ്ഥാനത്ത് ഇടം മാറ്റിവയ്ക്കും. സ്ഥലം നിറഞ്ഞാൽ കാൽനടക്കാർ വഴിയിൽ കാത്തിരിക്കും. ക്യൂ മുൻ കവാടം വരെ നീളാം. വിസ്തീർണവും ശേഷിയും അനുമാനങ്ങളാണ്.",
 "stalls":"ക്യാബിനുകൾ",
 "seats":"ഇരിപ്പിടങ്ങൾ",
 "outlets":"വിതരണ കേന്ദ്രങ്ങൾ",
 "spaces":"സ്ഥലങ്ങൾ",
 "care places":"ചികിത്സാ സൗകര്യങ്ങൾ",
 "desks":"കൗണ്ടറുകൾ",
 "Times start when a person enters the model. Starting at a later stop shortens the measured journey. Waiting includes gates, booking, facility queues and stationary delays during travel. Service time is separate.":"ഓരോ ആൾ പ്രവേശിക്കുമ്പോഴും സമയം കണക്കാക്കിത്തുടങ്ങും. പിന്നീട് വരുന്ന സ്ഥലത്ത് നിന്നു തുടങ്ങിയാൽ സമയം കുറയും. കവാടം, ബുക്കിങ്, സേവന ക്യൂ, വഴിയിലെ തടസ്സങ്ങൾ എന്നിവ കാത്തിരിപ്പിൽ ഉൾപ്പെടും. സേവനസമയം പ്രത്യേകം കണക്കാക്കുന്നു.",
 "Here":"ഇവിടെ",
 "Travelling out":"പുറത്തേക്കുള്ള യാത്രയിൽ",
 "Peak queue":"പരമാവധി ക്യൂ",
 "Passed":"കടന്നുപോയവർ",
 "Facility queues and usage":"സേവന ക്യൂവും ഉപയോഗവും",
 "Served":"സേവനം ലഭിച്ചു",
 "Mean Q min":"ശരാശരി ക്യൂ സമയം (മി.)",
 "Simulated outputs only. Queue space, staffing and service assumptions require local calibration.":"സിമുലേഷൻ ഫലങ്ങൾ മാത്രം. ക്യൂവിനുള്ള ഇടം, പോലീസ് വിന്യാസം, സൗകര്യങ്ങൾ എന്നിവ നേരിട്ട് അളന്ന് മാതൃക പരിശോധിക്കേണ്ടതാണ്.",
 "Start the strategy trials from the current minute, including active incidents.":"നിലവിലെ സംഭവങ്ങൾ ഉൾപ്പെടെ ഈ സമയം മുതൽ പരീക്ഷണം തുടങ്ങുക.",
 "Run two fresh 24-hour trials from the same initial counts and random seed. The current run stays paused and unchanged. Changes during the current run are treated as starting values. Manual incidents, holds and added groups are excluded.":"തുടക്കത്തിലെ ആളുകളും റാൻഡം സീഡും ഒരുപോലെ നിലനിർത്തി രണ്ട് 24 മണിക്കൂർ പരീക്ഷണങ്ങൾ നടത്തും. നിലവിലെ മാറ്റങ്ങൾ തുടക്കത്തിൽ ബാധകമാകും. കൈകൊണ്ട് ചേർത്ത സംഭവങ്ങളും നിയന്ത്രണങ്ങളും ആളുകളും ഒഴിവാക്കും. പ്രധാന സിമുലേഷൻ മാറില്ല.",
 "Test settings for trial B":"ബി പരീക്ഷണത്തിന്റെ ക്രമീകരണം",
 "Officers at steps":"പടിയിലെ പോലീസ്",
 "Assisted steps / min":"സഹായത്തോടെ പടി / മി.",
 "Parking spaces":"പാർക്കിങ് ഇടങ്ങൾ",
 "Meal hall seats":"ഭക്ഷണശാലയിലെ ഇരിപ്പിടങ്ങൾ",
 "Each strategy starts from the current minute with identical people, routes, scheduled events and future arrivals. The live run stays unchanged.":"ഒരേ ആളുകളും വഴികളും നിശ്ചയിച്ച സംഭവങ്ങളും ഭാവിയിലെ വരവുകളും ഉപയോഗിച്ച് ഈ സമയം മുതൽ ഓരോ രീതിയും പരീക്ഷിക്കുന്നു. നിലവിലെ സിമുലേഷൻ മാറില്ല.",
 "Metering halves releases toward stops at least 85% occupied or walking paths with a persistent queue. Other trials expand the bus fleet or every service with existing units. Added resources have no modelled cost.":"അടുത്ത സ്ഥലത്ത് 85% നിറയുകയോ വഴിയിൽ ക്യൂ തുടരുകയോ ചെയ്താൽ പുറപ്പെടൽ നിരക്ക് പകുതിയാക്കും. മറ്റ് പരീക്ഷണങ്ങളിൽ ബസുകളോ നിലവിലുള്ള സൗകര്യങ്ങളോ കൂട്ടും. അധിക ചെലവ് കണക്കാക്കിയിട്ടില്ല.",
 "Custom A/B":"സ്വന്തം A/B",
 "Read each strip from start to finish. Grey is empty, green is moving, amber and orange mark 70% and 85% of modelled space, and red marks stopped walkers. Densities are people per m² in the busiest section. Length is the furthest queue reach from the obstacle or gate.":"ഇടത്തു നിന്ന് വലത്തേക്ക് വായിക്കുക. ചാരനിറം ഒഴിഞ്ഞ ഭാഗവും പച്ച ചലനവും മഞ്ഞയും ഓറഞ്ചും 70%, 85% തിരക്കും ചുവപ്പ് നിശ്ചലരായ ആളുകളെയും കാണിക്കുന്നു. സാന്ദ്രത ഏറ്റവും തിരക്കുള്ള ഭാഗത്തെ ഒരു ചതുരശ്ര മീറ്ററിലുള്ള ആളുകളുടെ എണ്ണമാണ്. നീളം തടസ്സം മുതൽ ക്യൂവിന്റെ അവസാനം വരെയാണ്.",
 "Walking path":"നടപ്പാത",
 "Sections":"ഭാഗങ്ങൾ",
 "Stopped":"നിശ്ചലർ",
 "Length":"നീളം",
 "Roads and shuttles":"റോഡുകളും ബസുകളും",
 "Groups":"സംഘങ്ങൾ",
 "Riders":"യാത്രക്കാർ",
 "Delayed":"വൈകിയവർ",
 "Estimated lengths and line counts are adjustable. Rain increases the target spacing. Waiting at stops appears separately in the forecast.":"നീളവും വരികളുടെ എണ്ണവും മാറ്റാം. മഴയിൽ ആളുകൾക്കിടയിലെ അകലം കൂടും. സ്ഥലങ്ങളിലെ കാത്തിരിപ്പ് പ്രവചനത്തിൽ പ്രത്യേകം കാണിക്കുന്നു.",
 "Edit paths":"വഴികൾ മാറ്റുക",
 "Place an additional group at a stop in the current run. They enter its facility queues immediately. This is separate from future arrivals.":"നിലവിലെ സിമുലേഷനിലെ ഒരു സ്ഥലത്തേക്ക് കൂടുതൽ ആളുകളെ ചേർക്കുക. അവർ ഉടൻ തന്നെ അവിടത്തെ ക്യൂവിൽ ചേരും. പിന്നീട് എത്തുന്നവരുടെ എണ്ണത്തെ ഇത് ബാധിക്കില്ല.",
 "Tracked pilgrim":"പിന്തുടരുന്ന തീർഥാടകൻ",
 "Service areas":"സേവനമേഖലകൾ",
 "At-stop queues":"സ്ഥലത്തെ ക്യൂ",
 "person-min":"വ്യക്തി-മിനിറ്റ്",
 "elapsed":"കഴിഞ്ഞു",
 "places":"സ്ഥലങ്ങൾ",
 "lanes":"വരികൾ",
 "counters":"കൗണ്ടറുകൾ",
 "entered":"പ്രവേശിച്ചു",
 "at places":"സ്ഥലങ്ങളിൽ",
 "departed":"മടങ്ങി",
 "were present initially":"തുടക്കത്തിൽ ഉണ്ടായിരുന്നു",
 "scheduled arrivals and":"നിശ്ചയിച്ച വരവുകൾ,",
 "added manually":"കൂട്ടിച്ചേർത്തവർ",
 "Arrived":"എത്തി",
 "Left for":"പുറപ്പെട്ടു",
 "service":"സേവനം",
 "Virtual allocation":"വെർച്വൽ പ്രവേശനം",
 "Spot allocation at Nilakkal":"നിലയ്ക്കൽ സ്പോട്ട് പ്രവേശനം",
 "Departed from Nilakkal":"നിലയ്ക്കലിൽ നിന്ന് മടങ്ങി",
 "Laha · seeking admission":"ലാഹ · പ്രവേശനത്തിനായി കാത്തിരിക്കുന്നു",
 "Pilgrim":"തീർഥാടകൻ",
 "Ages":"പ്രായം",
 "Base pace":"അടിസ്ഥാന വേഗം",
 "Fatigue penalty":"ക്ഷീണം മൂലം വേഗക്കുറവ്",
 "Line":"വരി",
 "Vehicle":"വാഹനം",
 "Waiting on path":"വഴിയിൽ കാത്തിരിക്കുന്നു",
 "m in the last minute":"മീറ്റർ കഴിഞ്ഞ മിനിറ്റിൽ",
 "on board":"വാഹനത്തിൽ",
 "Path full toward":"വഴി നിറഞ്ഞു",
 "Waiting for a bus":"ബസ് കാത്തിരിക്കുന്നു",
 "Waiting for parking":"പാർക്കിങ് കാത്തിരിക്കുന്നു",
 "Holding for":"കാത്തിരിക്കുന്നു",
 "Spot counter paused":"സ്പോട്ട് കൗണ്ടർ നിർത്തിവച്ചു",
 "Strategy":"രീതി",
 "Change":"മാറ്റം",
 "Darshans":"ദർശനങ്ങൾ",
 "Remaining":"ബാക്കിയുള്ളവർ",
 "After 24 hours":"24 മണിക്കൂറിന് ശേഷം",
 "A · current settings":"A · ഇപ്പോഴത്തെ ക്രമീകരണം",
 "B · test":"B · പരീക്ഷണം",
 "Completed darshan":"ദർശനം കഴിഞ്ഞവർ",
 "Still in system":"ബാക്കിയുള്ളവർ",
 "Waiting at stops":"സ്ഥലങ്ങളിൽ കാത്തിരിക്കുന്നവർ",
 "Peak at-stop waiting":"സ്ഥലങ്ങളിലെ പരമാവധി കാത്തിരിപ്പ്",
 "Peak parking":"പരമാവധി പാർക്കിങ്",
 "Mean time · departed":"മടങ്ങിയവരുടെ ശരാശരി സമയം",
 "Largest local queue":"ഏറ്റവും വലിയ ക്യൂ",
 "Calculating both trials…":"രണ്ട് പരീക്ഷണങ്ങളും നടത്തുന്നു…",
 "Every walker on the selected stretch slows to 60% of their usual speed. Choose all walking paths for route-wide rain.":"തിരഞ്ഞെടുത്ത വഴിയിൽ വേഗം സാധാരണ വേഗത്തിന്റെ 60% ആകും. എല്ലായിടത്തും മഴ പരീക്ഷിക്കാൻ എല്ലാ നടപ്പാതകളും തിരഞ്ഞെടുക്കുക.",
 "A response team uses half of the selected gate’s release capacity while attending to a simulated emergency.":"അടിയന്തര സഹായം നൽകുമ്പോൾ കവാടത്തിന്റെ ശേഷി പകുതിയായി കുറയും.",
 "A barrier stops people at the midpoint. People beyond it can leave. The line grows toward the previous gate.":"വഴിയുടെ പകുതിയിൽ ആളുകളെ തടയും. തടസ്സം കടന്നവർക്ക് യാത്ര തുടരാം. ക്യൂ മുൻ കവാടത്തിലേക്ക് നീളും.",
 "The first available vehicle on this stretch stops with its riders. A shuttle fault also removes one bus from dispatch capacity.":"ഈ വഴിയിലെ ആദ്യ വാഹനം യാത്രക്കാരോടൊപ്പം നിൽക്കും. ബസ് തകരാറായാൽ ലഭ്യമായ ബസുകളുടെ എണ്ണത്തിൽ ഒന്ന് കുറയും.",
 "Stops new departures at this gate. Arrivals and ongoing services continue until the waiting area fills.":"പുതിയ പുറപ്പെടൽ നിർത്തും. ഇടം നിറയുന്നത് വരെ വരവും നിലവിലെ സേവനങ്ങളും തുടരും.",
 "Full route. Scroll or pinch to zoom, drag to pan. Use plus, minus, arrows and 0 for the whole route. First select a stop in the list to inspect its details.":"മുഴുവൻ വഴി. വലുതാക്കാൻ രണ്ട് വിരലുകൾ അകത്തുക. നീക്കാൻ വലിക്കുക. പ്ലസ്, മൈനസ്, അമ്പടയാളങ്ങൾ, 0 എന്നിവ ഉപയോഗിക്കാം. വിവരങ്ങൾക്ക് പട്ടികയിലെ സ്ഥലം തിരഞ്ഞെടുക്കുക.",
 "Age percentages must add up to 100.":"പ്രായവിഭാഗങ്ങളുടെ ആകെ ശതമാനം 100 ആകണം.",
 "The two forest shares cannot exceed 100% combined.":"രണ്ട് വനപാതകളിലെയും ആകെ വിഹിതം 100% കവിയരുത്.",
 "Use a total of at most 250,000 starting pilgrims.":"തുടക്കത്തിലെ ആകെ ആളുകൾ 250,000 കവിയരുത്.",
 "Edit step rates":"പടിയിലെ നിരക്ക് മാറ്റുക",
 "Running the 60-minute stair tests…":"പടിയിലെ 60 മിനിറ്റ് പരീക്ഷണം നടത്തുന്നു…",
 "Gate":"കവാടം",
 "Reference":"അവലംബം",
 "Reported":"പ്രസിദ്ധീകരിച്ചത്",
 "Simulated":"സിമുലേഷനിൽ",
 "Observed":"നിരീക്ഷിച്ചത്",
 "Error":"വ്യത്യാസം",
 "Gap to range":"പരിധിയിൽ നിന്നുള്ള വ്യത്യാസം",
 "In range":"പരിധിയിൽ",
 "Check any stop against your counts":"സ്ഥലങ്ങളിലെ കണക്കുകൾ നേരിട്ട് പരിശോധിക്കുക",
 "Field counts are temporary and are cleared when this panel closes.":"നേരിട്ട് നൽകിയ കണക്കുകൾ ഈ ജാലകം അടയ്ക്കുമ്പോൾ മായും.",

 'Clock':'സമയം','Day':'ദിവസം','Age':'പ്രായം','pace':'വേഗം','from now':'കഴിഞ്ഞ്','from start':'തുടക്കത്തിൽ നിന്ന്',
 'after darshan':'ദർശനത്തിന് ശേഷം','Total waiting':'ആകെ കാത്തിരിപ്പ്','Longest queue wait':'ഏറ്റവും നീണ്ട കാത്തിരിപ്പ്',
 'Highest stop occupancy':'കൂടുതൽ തിരക്ക്','Entry to':'പ്രവേശനം','Peak at':'പരമാവധി','places occupied':'സ്ഥലങ്ങൾ നിറഞ്ഞു',
 'was closed by schedule for':'സമയക്രമം അനുസരിച്ച് അടച്ചത്','of your wait':'കാത്തിരിപ്പിനിടെ',
 'in transit':'യാത്രയിൽ','so far':'ഇതുവരെ','Peak path occupancy':'വഴിയിലെ പരമാവധി തിരക്ക്','Walk':'നടത്തം','Shuttle':'ബസ്','Ride':'വാഹനം',
 'Waiting for space at':'പ്രവേശനത്തിന് കാത്തിരിക്കുന്നു','High occupancy':'ഉയർന്ന തിരക്ക്','At or above limit':'പരിധിയിലെത്തി അല്ലെങ്കിൽ കവിഞ്ഞു',
 'At limit':'പരിധിയിലെത്തി','Path queue toward':'വഴിയിലെ ക്യൂ','above area share':'പ്രദേശത്തിന്റെ പരിധി കവിഞ്ഞു',
 'No departures for':'പുറപ്പെടൽ ഉണ്ടായിട്ടില്ല','without departures by':'പുറപ്പെടൽ ഇല്ലാതാകുന്നത്','Watch':'ശ്രദ്ധിക്കുക','Full':'നിറഞ്ഞു','High':'ഉയർന്നത്',
 'flagged':'മുന്നറിയിപ്പുകൾ','active or scheduled':'തുടരുന്നതോ നിശ്ചയിച്ചതോ','active':'തുടരുന്നു','now':'ഇപ്പോൾ','No flags':'മുന്നറിയിപ്പില്ല',
 'next':'അടുത്ത','peak':'പരമാവധി','Peak':'പരമാവധി','Longest queue':'ഏറ്റവും വലിയ ക്യൂ','stopped toward':'വഴിയിൽ നിൽക്കുന്നവർ',
 'Closed now':'ഇപ്പോൾ അടച്ചിരിക്കുന്നു','Opens':'തുറക്കും','Closes':'അടയ്ക്കും','tomorrow':'നാളെ','Held until':'തടഞ്ഞിരിക്കുന്നത് വരെ',
 'already present':'ഇപ്പോൾ ഉള്ളവർ','Total share':'ആകെ വിഹിതം','assigned':'നിയോഗിച്ചു','in reserve':'കരുതൽ സേനയിൽ',
 'occupied':'നിറഞ്ഞു','here':'ഇവിടെ','walking or waiting':'നടക്കുകയോ കാത്തിരിക്കുകയോ ചെയ്യുന്നു','Densest section':'ഏറ്റവും തിരക്കുള്ള ഭാഗം',
 'people':'ആളുകൾ','lines':'വരികൾ','stopped':'നിൽക്കുന്നു','waiting':'കാത്തിരിക്കുന്നു','Next stop':'അടുത്ത സ്ഥലം',
 'travelling':'യാത്രയിൽ','base time':'അടിസ്ഥാന സമയം','min':'മിനിറ്റ്','h':'മണിക്കൂർ','left':'ബാക്കി','At':'സമയം',
 'to':'→','at':'·','of':'/','in':'അടുത്ത','is closed in this scenario':'ഈ സിമുലേഷനിൽ അടച്ചിരിക്കുന്നു',
 'No shuttle buses are operating at':'ബസുകൾ ലഭ്യമല്ല','Departures are disabled at':'പുറപ്പെടൽ ഇല്ല','is unavailable at':'ലഭ്യമല്ല',
 'Times and waits cover only the part simulated':'യാത്ര പൂർത്തിയാക്കിയ ഭാഗത്തെ സമയം മാത്രമാണ് കാണിക്കുന്നത്',
 'Darshan is closed in this scenario':'ഈ സിമുലേഷനിൽ ദർശനം ഇല്ല',
 'The seven-day simulation ended before the journey finished':'യാത്ര പൂർത്തിയാകും മുമ്പ് ഏഴ് ദിവസം കഴിഞ്ഞു',
 'is full and has no departures in this scenario':'നിറഞ്ഞിരിക്കുന്നു. ഈ സിമുലേഷനിൽ ആരും പുറപ്പെടുന്നില്ല',
 'of typical speed for your age group':'നിങ്ങളുടെ പ്രായത്തിലുള്ളവരുടെ സാധാരണ വേഗത്തിൽ നിന്ന്',
 'vehicle groups travelling':'വാഹനസംഘങ്ങൾ യാത്രയിൽ','delayed passengers':'തടസ്സപ്പെട്ട യാത്രക്കാർ','present':'ഇവിടെയുണ്ട്','travelling out':'പുറപ്പെടുന്നു',
 'officers':'പോലീസുകാർ','Click to edit':'മാറ്റാൻ അമർത്തുക','Click to zoom in':'വലുതാക്കാൻ അമർത്തുക','Click to inspect':'വിശദാംശങ്ങൾക്ക് അമർത്തുക',
 'Click to follow':'പിന്തുടരാൻ അമർത്തുക','Release':'വിടുക','Facilities & service':'സൗകര്യങ്ങളും സേവനവും','Booking':'ബുക്കിങ്',
 'Departure line':'പുറപ്പെടുന്ന വരി','Departure queue':'പുറപ്പെടാനുള്ള ക്യൂ','Service area':'സേവന സ്ഥലം','Booking queue':'ബുക്കിങ് ക്യൂ'
}
// Recognize complete labels first. Use the phrase list for counts, timestamps,
// route names and other small dynamic labels, leaving long source prose intact.
const mlTerms={...mlPhrases,...malayalam}
const mlPattern=new RegExp('\\b(?:'+Object.keys(mlTerms).filter(k=>k.length<55).sort((a,b)=>b.length-a.length)
 .map(k=>k.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')).join('|')+')\\b','g')
function translate(value){
 if(language!=='ml'||typeof value!=='string'||!/[A-Za-z]/.test(value))return value
 const key=value.trim()
 if(Object.hasOwn(mlTerms,key))return value.replace(key,mlTerms[key])
 if(key.startsWith('Watch starts at ')){
  const [a,b]=key.match(/\d+%/g)
  return 'ശ്രദ്ധാ പരിധി '+a+', ഉയർന്ന തിരക്കിന്റെ പരിധി '+b+'. നിങ്ങൾ നടന്ന ഭാഗത്തെ തിരക്കാണ് അളക്കുന്നത്. വഴിയിലെ തടസ്സങ്ങൾ ക്യൂ സമയത്തിൽ നിന്ന് വേറെയാണ്.'
 }
 if(key.startsWith('100% uses your age group')){
  const match=key.match(/On the (.*?) to (.*?) path, this setting gives about ([\d.]+)/)
  const lead='100% നിങ്ങളുടെ പ്രായത്തിലുള്ളവരുടെ സാധാരണ വേഗമാണ്.'
  return match?lead+' '+translate(match[1])+' → '+translate(match[2])+' വഴിയിൽ തിരക്ക്, തടസ്സം, ക്ഷീണം എന്നിവയ്ക്കു മുമ്പുള്ള വേഗം ഏകദേശം '+match[3]+' കി.മീ./മണിക്കൂർ.':lead
 }
 if(key.startsWith('Use release / hold minutes'))return 'കടത്തിവിടുന്നതും തടയുന്നതും മാറിമാറി ക്രമീകരിക്കാൻ മിനിറ്റ് നൽകുക. ചക്രം അർധരാത്രിയിൽ തുടങ്ങും. തടയുന്ന സമയം പൂജ്യമായാൽ തുറന്നിരിക്കുമ്പോൾ തുടർച്ചയായി കടത്തിവിടും. നിലവിലെ സമയം '+key.slice(-10)
 if(key.startsWith('Capacity counts '))return 'ശേഷിയുടെ അളവ് · '+translate(key.slice(16,key.indexOf('.')))+'. ഒരു ഇടവേളയിൽ '+(key.includes('screening')?'ഓരോ പരിശോധനാ വരിയിലും അഞ്ച് പേർക്ക്':'ഓരോ യൂണിറ്റിലും ഒരാൾക്ക്')+' സേവനം ലഭിക്കും. ശേഷി പൂജ്യമായാൽ ക്യൂ തുടരും. ഒഴിവാക്കാൻ ആവശ്യക്കാരുടെ വിഹിതം പൂജ്യമാക്കുക.'
 if(key.includes('people in transit, including')){
  const [total,walk,bus]=key.match(/\d[\d,]*/g)
  return 'യാത്രയിൽ '+total+' പേർ. വഴിയിൽ തടസ്സപ്പെട്ട '+walk+' പേരും വാഹനത്തിൽ വൈകിയ '+bus+' പേരും ഉൾപ്പെടുന്നു. ഏറ്റവും തിരക്കുള്ള ഭാഗം കാണാൻ വഴി തിരഞ്ഞെടുക്കുക.'
 }
 if(key.startsWith('Test a disruption from '))return key.match(/\d\d:\d\d/)[0]+' IST മുതൽ തടസ്സം പരീക്ഷിക്കാം. സമയം സിമുലേഷനിലെ മിനിറ്റിലാണ്. മുൻകൂട്ടി ചേർത്ത സംഭവങ്ങൾ പ്രവചനത്തിലും താരതമ്യത്തിലും ഉൾപ്പെടും. വീണ്ടും തുടങ്ങുമ്പോൾ ഇവ നീങ്ങും.'
 if(key.includes('of completed queue waits'))return key.split(' ')[0]+' മിനിറ്റ് കാത്തിരിപ്പും വഴിയിലെ തടസ്സങ്ങളും.'+(key.includes('Logging')?' തിരഞ്ഞെടുത്ത സമയം മുതൽ രേഖപ്പെടുത്തി.':' ഈ സംഘത്തിലെ ആദ്യത്തെയാൾ.')
 if(key.length>160)return value
 return value.replace(mlPattern,match=>mlTerms[match])
}

const translatedNodes=new WeakMap()
const labelAttrs=['aria-label','aria-valuetext','placeholder','title','label']
let languageObserver
function localizeNode(node){
 if(node.nodeType===1&&node.matches('script,style,template,textarea,[translate=no]'))return
 if(node.nodeType!==3&&node.nodeType!==1)return
 const attrs=node.nodeType===3?['text']:labelAttrs
 for(const key of attrs){
  const current=key==='text'?node.data:node.getAttribute(key)
  if(!current)continue
  const memo=translatedNodes.get(node)||{}
  const before=memo[key]
  const original=before&&before.out===current?before.original:current
  const out=translate(original)
  if(out===current)continue
  if(key==='text')node.data=out
  else node.setAttribute(key,out)
  memo[key]={original,out}
  translatedNodes.set(node,memo)
 }
 for(let child=node.firstChild;child;child=child.nextSibling)localizeNode(child)
}
function applyLanguage(){
 if(!document.documentElement||!window.MutationObserver)return
 languageObserver?.disconnect()
 document.documentElement.lang=language
 document.title=tr('Sabarimala · Pilgrimage simulator','ശബരിമല · തീർഥയാത്രാ സിമുലേഷൻ')
 $('language').textContent=tr('മലയാളം','English')
 $('language').lang=tr('ml','en')
 localizeNode(document.body)
 if(language==='en')return
 languageObserver??=new window.MutationObserver(changes=>{
  languageObserver.disconnect()
  for(const change of changes){
   if(!change.target.isConnected||change.target.parentElement?.closest('[translate=no],textarea,script,style'))continue
   if(change.type==='childList'){
    for(const n of change.addedNodes)if(n.isConnected)localizeNode(n)
   }else localizeNode(change.target)
  }
  observeLabels()
 })
 observeLabels()
}
function observeLabels(){
 languageObserver.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:labelAttrs})
}
function startLanguage(){
 if(!document.documentElement)return
 const desktop=document.querySelector('header .actions'),mobile=$('mobileLinks')
 const toggle=$('routeToggle')
 const controls=Array.from(desktop.children).filter(el=>el.id!=='language'&&el!==toggle)
 const narrow=window.matchMedia('(max-width:680px)')
 function placeLinks(){
  if(narrow.matches)mobile.append(...controls)
  else toggle.before(...controls)
 }
 placeLinks()
 narrow.addEventListener('change',placeLinks)
 try{if(localStorage.getItem('sabarimala-language')==='ml')language='ml'}catch{}
 applyLanguage()
}
function switchLanguage(){
 language=tr('ml','en')
 try{localStorage.setItem('sabarimala-language',language)}catch{}
 applyLanguage()
 modeControls();mountainControls();activeButtons();invalidate();refresh();resize();draw()
}
function sourceNotes(){
 const reference=$('references').innerHTML
 if(language==='en')return reference
 return note('ഇതൊരു പരീക്ഷണ മാതൃകയാണ്. യഥാർഥ തിരക്ക് നിയന്ത്രിക്കാനോ സുരക്ഷ, പോലീസ് വിന്യാസം, യാത്രാസമയം എന്നിവ തീരുമാനിക്കാനോ ഉപയോഗിക്കരുത്.','caution')+
  '<h3>യാത്ര പരീക്ഷിക്കാൻ</h3><p>സ്ഥലം, എത്തുന്ന സമയം, പ്രായം, വേഗം എന്നിവ തിരഞ്ഞെടുക്കുക. കഴിഞ്ഞ സമയം നൽകിയാൽ അടുത്ത ദിവസത്തെ ആ സമയമാണ് ഉപയോഗിക്കുക. ബുക്കിങ് ഉള്ള ഒരാളുടെ യാത്രയാണ് കണക്കാക്കുന്നത്. പമ്പ വഴി നിലയ്ക്കലിലാണ് മടക്കം. വാട്‌സ്ആപ്പ് തുറക്കുമ്പോൾ പ്രിവ്യൂവിലെ സന്ദേശം മാത്രമാണ് പങ്കിടുന്നത്.</p>'+
  '<h3>കണക്കുകൾ എങ്ങനെ വായിക്കാം</h3><p>മുൻ ദിവസങ്ങളിലെ കണക്കുകൾ കേരള സർക്കാർ പ്രസിദ്ധീകരിച്ച ആകെ വരവിനെ അടിസ്ഥാനമാക്കിയുള്ളതാണ്. മണിക്കൂർ തിരിച്ചുള്ള തിരക്കും കാത്തിരിപ്പും സിമുലേഷനിൽ കണക്കാക്കുന്നു. ജില്ലാ പോർട്ടലിലെ ക്യൂ വിവരങ്ങൾ പ്രത്യേകം കാണാം. അവ സിമുലേഷൻ മാറ്റില്ല.</p>'+
  '<p>രണ്ട് വിരലുകൾ അകത്തി ഭൂപടം വലുതാക്കാം. സ്ഥലം തിരഞ്ഞെടുത്താൽ സേവനങ്ങൾ, സമയക്രമം, ക്യൂ, തിരക്ക് എന്നിവ കാണാം. മുന്നറിയിപ്പുകളുടെ പരിധി പരീക്ഷണത്തിനുള്ളതാണ്.</p>'+
  '<p>പൊതു വെബ്സൈറ്റിലെ സന്ദർശനവും യാത്രാ പരീക്ഷണം പൂർത്തിയാക്കിയോ എന്നതും GoatCounter രേഖപ്പെടുത്തുന്നു. ഓഫ്‌ലൈൻ പതിപ്പിൽ ഇത് പ്രവർത്തിക്കില്ല.</p>'+
  '<details translate="no" lang="en"><summary>കൂടുതൽ വിവരങ്ങളും അവലംബങ്ങളും (English)</summary>'+reference+'</details>'
}
