// Waffle On word lists. Each category is one string, words separated by "|".
// Three packs: "adult" (grown-ups), "kids" (easier words) and "brainy" (harder words for quiz fans).
// Nine categories. Keep every word unique within its pack, plain letters only (no accents).
// tests/game.test.js checks the counts and spots duplicates.
var WORDS_RAW = {
  adult: {
    object: "Toaster|Umbrella|Kettle|Wheelbarrow|Stapler|Tin opener|Hairdryer|Colander|Teapot|Ironing board|Hot water bottle|" +
      "Paperclip|Corkscrew|Thermostat|Vacuum cleaner|Lawnmower|Wellington boot|Satnav|Remote control|Washing line|" +
      "Scissors|Torch|Padlock|Compass|Telescope|Trampoline|Snooker cue|Cricket bat|Dartboard|Jigsaw puzzle|Deckchair|" +
      "Bunk bed|Wardrobe|Doormat|Radiator|Light switch|Fire extinguisher|Smoke alarm|Pepper grinder|Rolling pin|Whisk|" +
      "Frying pan|Chopsticks|Tea towel|Sponge|Nail clippers|Tweezers|Razor|Toothbrush|Hairbrush|Sunglasses|Bow tie|" +
      "Handbag|Rucksack|Suitcase|Passport|Wallet|Calculator|Typewriter|Gramophone|Cassette tape|Microwave|Dishwasher|" +
      "Washing machine|Tumble dryer|Fridge magnet|Door knocker|Letterbox|Weather vane|Bird table|Garden gnome|Barbecue|" +
      "Hosepipe|Watering can|Spade|Secateurs|Stepladder|Toolbox|Spirit level|Tape measure|Hammer|Screwdriver|Spanner|" +
      "Power drill|Sandpaper|Paintbrush|Easel|Highlighter|Pencil sharpener|Rubber band|Drawing pin|Sellotape|" +
      "Bubble wrap|Cardboard box|Carrier bag|Piggy bank|Cash machine|Parking meter|Traffic cone|Speed camera|Postbox|" +
      "Telephone box|Street lamp|Park bench|Bus shelter|Turnstile|Escalator|Revolving door|Fire engine|Ambulance|" +
      "Tractor|Bulldozer|Crane|Canal boat|Rowing boat|Hot air balloon|Parachute|Skateboard|Unicycle|Tandem|Pogo stick|" +
      "Space hopper|Roller skates|Ice skates|Surfboard|Snorkel|Wetsuit|Life jacket|Anchor|Binoculars|Magnifying glass|" +
      "Microscope|Stethoscope|Thermometer|Plaster|Bandage|Crutches|Wheelchair|Hearing aid|Contact lens|False teeth|Wig|" +
      "Lipstick|Perfume|Hair straighteners|Curlers|Cufflinks|Top hat|Bowler hat|Flat cap|Bobble hat|Dressing gown|" +
      "Slippers|Pyjamas|Duvet|Pillow|Alarm clock|Cuckoo clock|Grandfather clock|Hourglass|Sundial|Egg timer|Stopwatch|" +
      "Metronome|Kazoo|Bagpipes|Accordion|Tambourine|Typewriter ribbon|Safety pin|Thimble|Pin cushion|Sewing machine|" +
      "Spinning wheel|Iron|Chopping board|Cheese grater|Potato masher|Ladle|Spatula|Garlic press|Measuring jug|" +
      "Mixing bowl|Casserole dish|Slow cooker|Air fryer|Toastie maker|Bread bin|Biscuit tin|Egg cup|Butter dish|" +
      "Salt shaker|Gravy boat|Tea cosy|Coaster|Oven glove|Washing-up bowl|Dustpan and brush|Mop and bucket|" +
      "Feather duster|Broom|Door handle|Letter opener|Photo frame|Lava lamp|Candlestick|Bookmark|Fountain pen|" +
      "Briefcase|Filing cabinet|Hole punch|Whiteboard|Noticeboard|Printer|Mouse mat|Keyboard|Laptop|Games console|" +
      "Headphones|Selfie stick|Power bank|Charger|Smartwatch|Spectacles|Monocle|Umbrella stand|Doorstop|Hammock|" +
      "Sleeping bag|Camping stove|Thermos flask|Picnic basket|Windbreak|Sun lounger|Beach towel|Fishing rod|Dumbbell|" +
      "Yoga mat|Punch bag|Boxing gloves|Snow globe|Christmas tree|Advent calendar|Cracker|Pinata|Birthday candle|" +
      "Gift tag|Wrapping paper|Greetings card|Wedding ring|Engagement ring|Crown|Sceptre|Throne|Chandelier|" +
      "Four-poster bed|Chaise longue|Rocking chair|Beanbag|Footstool|Coffee table|Bookcase|Sideboard|Mantelpiece|" +
      "Fireplace|Poker|Log burner|Coal scuttle|Bellows|Toasting fork|Candy floss machine|Popcorn machine|Ice cream van|" +
      "Milk float|Hearse|Limousine|Taxi|Double-decker bus|Tram|Cable car|Funicular|Lighthouse|Windmill|Watermill",

    person: "Sherlock Holmes|Mary Poppins|Paddington Bear|Winston Churchill|Queen Victoria|Henry the Eighth|" +
      "William Shakespeare|Charles Dickens|Jane Austen|Isaac Newton|Albert Einstein|Charles Darwin|" +
      "Florence Nightingale|Captain Cook|Robin Hood|King Arthur|Merlin|Dick Turpin|Guy Fawkes|Boudicca|Julius Caesar|" +
      "Cleopatra|Napoleon|Leonardo da Vinci|Mozart|Beethoven|Elvis Presley|David Bowie|Freddie Mercury|Paul McCartney|" +
      "Adele|Ed Sheeran|Taylor Swift|Beyonce|Elton John|Kylie Minogue|Cliff Richard|Tom Jones|Dolly Parton|" +
      "David Attenborough|Delia Smith|Mary Berry|Gordon Ramsay|Jamie Oliver|Paul Hollywood|Rowan Atkinson|Mr Bean|" +
      "Del Boy|Basil Fawlty|Blackadder|Captain Mainwaring|Hyacinth Bucket|Father Christmas|Tooth Fairy|Easter Bunny|" +
      "Superman|Batman|Spider-Man|Wonder Woman|Harry Potter|Hermione Granger|Gandalf|Frodo|Darth Vader|Yoda|James Bond|" +
      "Indiana Jones|Willy Wonka|Cruella de Vil|Peter Pan|Captain Hook|Cinderella|Snow White|Little Red Riding Hood|" +
      "Goldilocks|Humpty Dumpty|Bob the Builder|Postman Pat|Fireman Sam|Wallace and Gromit|Shaun the Sheep|Peppa Pig|" +
      "Lionel Messi|Cristiano Ronaldo|David Beckham|Usain Bolt|Mo Farah|Serena Williams|Andy Murray|Lewis Hamilton|" +
      "Ian Botham|Tiger Woods|Muhammad Ali|Jessica Ennis|Tom Daley|Bobby Moore|Gary Lineker|Wayne Rooney|Harry Kane|" +
      "Jonny Wilkinson|Steve Redgrave|Roger Federer|Nelson Mandela|Mahatma Gandhi|Martin Luther King|Rosa Parks|" +
      "Marie Curie|Ada Lovelace|Alan Turing|Stephen Hawking|Neil Armstrong|Buzz Aldrin|Tim Berners-Lee|Steve Jobs|" +
      "Bill Gates|Walt Disney|Charlie Chaplin|Laurel and Hardy|Marilyn Monroe|Audrey Hepburn|Tom Hanks|Meryl Streep|" +
      "Julia Roberts|Judi Dench|Ian McKellen|Hugh Grant|Colin Firth|Ant and Dec|Holly Willoughby|Graham Norton|" +
      "Bruce Forsyth|Eric Morecambe|The Two Ronnies|Billy Connolly|Lenny Henry|Victoria Wood|Joanna Lumley|Dawn French|" +
      "Michael McIntyre|Terry Wogan|Noel Edmonds|Cilla Black|Vera Lynn|Nigella Lawson|Princess Diana|Prince William|" +
      "Dentist|Plumber|Vicar|Milkman|Lollipop lady|Traffic warden|Lifeguard|Referee|Hairdresser|Window cleaner|Binman|" +
      "Chimney sweep|Auctioneer|Ballerina|Pirate|Cowboy|Knight|Wizard|Mermaid|Vampire|Zombie|Scarecrow|Pharaoh|Viking|" +
      "Roman soldier|Highwayman|Town crier|Beefeater|Morris dancer|Magician|Ringmaster|Detective|Spy|Burglar|Astronaut|" +
      "Queen Elizabeth the Second|King Charles the Third|Margaret Thatcher|Alfred the Great|William the Conqueror|" +
      "Richard the Lionheart|Elizabeth the First|Oliver Cromwell|Anne Boleyn|Horatio Nelson|Duke of Wellington|" +
      "Isambard Kingdom Brunel|Alexander Graham Bell|Thomas Edison|Christopher Columbus|Marco Polo|Amelia Earhart|" +
      "Wright brothers|Sir Francis Drake|Sir Walter Raleigh|Captain Scott|Ernest Shackleton|Edmund Hillary|" +
      "Mother Teresa|Joan of Arc|Genghis Khan|Alexander the Great|Marie Antoinette|Vincent van Gogh|Pablo Picasso|" +
      "Claude Monet|Salvador Dali|Banksy|Michelangelo|Hercule Poirot|Miss Marple|Inspector Clouseau|Mr Darcy|" +
      "Oliver Twist|Fagin|Ebenezer Scrooge|Long John Silver|Captain Jack Sparrow|Count Dracula|Dr Jekyll|Mr Hyde|" +
      "Alice in Wonderland|Mad Hatter|Queen of Hearts|Dorothy|Wicked Witch of the West|Gollum|Bilbo Baggins|Aragorn|" +
      "Dumbledore|Voldemort|Hagrid|Luke Skywalker|Princess Leia|Han Solo|Chewbacca|Obi-Wan Kenobi|Simba|" +
      "Michael Jackson|Madonna|Whitney Houston|Stevie Wonder|Bob Marley|John Lennon|Ringo Starr|Mick Jagger|" +
      "Rod Stewart|Amy Winehouse|Harry Styles|Dua Lipa|Lady Gaga|Rihanna|Justin Bieber|Ariana Grande|Eminem|" +
      "Sean Connery|Roger Moore|Daniel Craig|Emma Watson|Daniel Radcliffe|Benedict Cumberbatch|Tom Cruise|Brad Pitt|" +
      "Leonardo DiCaprio|Will Smith|Arnold Schwarzenegger|Sylvester Stallone|Clint Eastwood|Michael Caine|Helen Mirren|" +
      "Maggie Smith|Kate Winslet|Keira Knightley|Idris Elba|Dwayne Johnson|Jackie Chan|Bruce Lee|Hugh Jackman|" +
      "Davina McCall|Alan Carr|Jonathan Ross|Peter Kay|John Cleese|Stephen Fry|Alan Sugar|Simon Cowell|Prince Harry|" +
      "Kate Middleton|Gareth Southgate|Steven Gerrard|Frank Lampard|Alan Shearer|Rory McIlroy|Nick Faldo|Chris Hoy|" +
      "Laura Kenny|Nicola Adams|Paula Radcliffe|Kelly Holmes|Linford Christie|Sebastian Coe|Torvill and Dean|" +
      "Eddie the Eagle|Tyson Fury|Anthony Joshua|Frank Bruno|Henry Cooper",

    action: "Sneezing|Yawning|Hiccuping|Snoring|Sleepwalking|Daydreaming|Juggling|Knitting|Sewing|Baking|Whisking|" +
      "Kneading dough|Flipping a pancake|Carving a turkey|Washing up|Ironing|Hoovering|Mowing the lawn|Hanging washing|" +
      "Making the bed|Painting a wall|Wallpapering|Hammering a nail|Sawing wood|Digging a hole|Planting seeds|Weeding|" +
      "Pruning roses|Skateboarding|Skiing|Snowboarding|Surfing|Windsurfing|Water skiing|Scuba diving|Swimming|Diving|" +
      "Rowing|Canoeing|Sailing|Fishing|Hiking|Rock climbing|Abseiling|Bungee jumping|Skydiving|Hang gliding|" +
      "Paragliding|Cycling|Jogging|Sprinting|Hurdling|Pole vaulting|Long jump|Javelin throwing|Weightlifting|Boxing|" +
      "Wrestling|Fencing|Archery|Ten pin bowling|Throwing darts|Playing snooker|Golfing|Putting|Playing tennis|" +
      "Playing badminton|Table tennis|Playing squash|Playing volleyball|Rugby tackle|Taking a penalty|Scoring a goal|" +
      "Bowling at cricket|Batting|Catching a ball|Throwing a boomerang|Skipping|Hula hooping|Hopscotch|Cartwheel|" +
      "Somersault|Handstand|Doing the splits|Limbo dancing|Tap dancing|Ballroom dancing|Line dancing|Breakdancing|" +
      "Moonwalking|Conducting an orchestra|Playing the drums|Playing the violin|Playing the trumpet|Playing the piano|" +
      "Strumming a guitar|Singing karaoke|Beatboxing|Busking|Applauding|Saluting|Winking|Shrugging|Tiptoeing|Marching|" +
      "Limping|Stumbling|Tripping over|Slipping on a banana skin|Sliding down a banister|Climbing a tree|" +
      "Falling asleep|Flossing|Gargling|Shaving|Putting on make-up|Blow-drying hair|Getting a haircut|Tying a tie|" +
      "Tying shoelaces|Doing up buttons|Zipping a coat|Texting|Taking a selfie|Video calling|Typing|Posting a letter|" +
      "Reading a map|Parallel parking|Changing a tyre|Hitchhiking|Queueing|Hailing a taxi|Haggling|Window shopping|" +
      "Proposing|Kissing|Hugging|High five|Shaking hands|Arm wrestling|Tug of war|Pillow fight|Playing hide and seek|" +
      "Blowing out candles|Opening presents|Decorating a Christmas tree|Carol singing|Trick or treating|" +
      "Toasting marshmallows|Pitching a tent|Building a sandcastle|Skimming stones|Flying a kite|Feeding the ducks|" +
      "Walking the dog|Stroking a cat|Milking a cow|Shearing a sheep|Riding a horse|Mucking out|Herding sheep|" +
      "Yodelling|Doing a cartwheel|Putting up a tent|Assembling flat-pack furniture|Hanging wallpaper|Painting a fence|" +
      "Walking a tightrope|Pulling a cracker|Blowing a raspberry|Burping|Biting your nails|Cracking your knuckles|" +
      "Doing a jigsaw|Sewing on a button|Threading a needle|Playing air guitar|Directing traffic|Eavesdropping|" +
      "Gossiping|Eloping|Apologising|Bluffing|Procrastinating|Panicking|Tobogganing|Brainstorming|Sunbathing|" +
      "Skinny dipping|Backpacking|Speed dating|Belly dancing|Moshing|Headbanging|Crowd surfing|Stage diving|" +
      "Karaoke singing|Auditioning|Heckling|Booing|Curtseying|Bowing|Goose stepping|Spinning plates|Plate smashing|" +
      "Egg and spoon racing|Bobbing for apples|Making a wish|Crossing your fingers|Touching wood|Saying grace|Toasting|" +
      "Clinking glasses|Popping a cork|High fiving|Fist bumping|Air kissing|Cuddling|Spooning|Tickling|Poking|Elbowing|" +
      "Nudging|Eye rolling|Facepalming|Fidgeting|Twiddling your thumbs|Drumming your fingers|Tapping your foot|Pacing|" +
      "Pottering|Dithering|Loitering|Lurking|Skulking|Creeping|Prowling|Stalking|Pouncing|Ambushing|Dodging|Ducking|" +
      "Weaving|Wobbling",

    nature: "Hedgehog|Badger|Fox|Otter|Red squirrel|Barn owl|Kingfisher|Puffin|Robin|Magpie|Pigeon|Seagull|Swan|Heron|" +
      "Woodpecker|Cuckoo|Peacock|Flamingo|Penguin|Ostrich|Eagle|Vulture|Parrot|Toucan|Crocodile|Alligator|Chameleon|" +
      "Tortoise|Komodo dragon|Cobra|Python|Frog|Toad|Newt|Salamander|Dolphin|Killer whale|Blue whale|Seal|Walrus|" +
      "Octopus|Jellyfish|Starfish|Seahorse|Lobster|Crab|Shark|Stingray|Piranha|Salmon|Trout|Goldfish|Giraffe|Elephant|" +
      "Rhinoceros|Hippopotamus|Zebra|Cheetah|Leopard|Lion|Tiger|Panda|Polar bear|Grizzly bear|Koala|Kangaroo|Platypus|" +
      "Wombat|Sloth|Gorilla|Chimpanzee|Orangutan|Lemur|Meerkat|Camel|Llama|Bison|Reindeer|Moose|Wolf|Bat|Mole|Hamster|" +
      "Rabbit|Beaver|Porcupine|Armadillo|Anteater|Bumblebee|Ladybird|Butterfly|Dragonfly|Grasshopper|Spider|Scorpion|" +
      "Snail|Slug|Earthworm|Mosquito|Glow-worm|Oak tree|Weeping willow|Silver birch|Conker|Acorn|Pine cone|Bluebell|" +
      "Daffodil|Sunflower|Poppy|Daisy|Rose|Thistle|Dandelion|Nettle|Ivy|Moss|Mushroom|Toadstool|Seaweed|Cactus|" +
      "Venus flytrap|Bamboo|Rainforest|Desert|Glacier|Iceberg|Volcano|Earthquake|Tsunami|Tornado|Hurricane|" +
      "Thunderstorm|Lightning|Rainbow|Blizzard|Fog|Frost|Drought|Heatwave|Waterfall|Geyser|Canyon|Cave|Cliff|Island|" +
      "Lagoon|Coral reef|Tide|Estuary|Meadow|Marsh|Moor|Valley|Mountain|Sand dune|Quicksand|Avalanche|Northern lights|" +
      "Solar eclipse|Full moon|Shooting star|Milky Way|Comet|Black hole|Tadpole|Caterpillar|Chrysalis|Beehive|Pelican|" +
      "Blackbird|Sparrow|Hawk|Emu|Jaguar|Panther|Coyote|Lynx|Alpaca|Sea lion|Manatee|Clownfish|Eel|Hammerhead shark|" +
      "Great white shark|Narwhal|Iguana|Gecko|Rattlesnake|Tarantula|Praying mantis|Firefly|Wasp|Hornet|Pine tree|" +
      "Redwood|Palm tree|Stinging nettle|Tulip|Lavender|Orchid|Lily pad|Fern|Holly|Mistletoe|Hailstone|Drizzle|Flood|" +
      "Stalactite|Swamp",

    sport: "Football|Rugby|Cricket|Tennis|Golf|Darts|Snooker|Pool|Bowls|Croquet|Badminton|Squash|Netball|Hockey|Basketball|" +
      "Baseball|Volleyball|Judo|Karate|Sumo wrestling|Gymnastics|Trampolining|Synchronised swimming|Water polo|" +
      "Kayaking|Ice skating|Curling|Ice hockey|Bobsleigh|Mountain biking|Horse racing|Show jumping|Polo|Marathon|" +
      "Hurdles|Pole vault|High jump|Javelin|Discus|Shot put|Relay race|Triathlon|Formula One|Go karting|Penalty kick|" +
      "Corner kick|Offside|Hat-trick|Hole in one|Bullseye|Home run|Slam dunk|Goalkeeper|Yellow card|Red card|Golf club|" +
      "Tennis racket|Ice rink|Swimming goggles|Hockey stick|Rugby scrum|Fly fishing|Bird watching|Gardening|" +
      "Photography|Painting|Pottery|Origami|Chess|Crossword|Sudoku|Stamp collecting|Train spotting|Model railway|" +
      "Metal detecting|Scrapbooking|Calligraphy|Candle making|Embroidery|Crochet|Woodwork|Beekeeping|Camping|" +
      "Geocaching|Karaoke|Escape room|Magic tricks|Ventriloquism|Book club|Allotment|Morris dancing|Ballet|Yoga|Zumba|" +
      "Wild swimming|Paddleboarding|Crazy golf|Ten-pin bowling|Card game|Board game|Lawn bowls|Pilates|Fell walking|" +
      "Gym|Personal trainer|Running club|Parkrun|Medal ceremony|Boules|Skittles|Cribbage|Quoits|Orienteering|Rambling|" +
      "Clay pigeon shooting|Falconry|Quilting|Whittling|Wine tasting|Cake decorating|Flower arranging|Bonsai|Sketching|" +
      "Life drawing|Amateur dramatics|Choir|Brass band|Bell ringing|Dungeons and Dragons|Drone flying|Stargazing|" +
      "Foraging|Dog show|Pigeon racing|Whippet racing|Wimbledon|Premier League|Grand slam|Tour de France|Super Bowl|" +
      "The Ashes|Boat Race|Six Nations|Ryder Cup|Cup final|Olympic Games|World Cup|Grand National|Penalty shootout|" +
      "Own goal|Free kick|Throw-in|Half-time|Extra time|Scoreboard|Stadium|Golf course|Putting green|Bunker|" +
      "Snooker hall|Bowling alley|Fantasy football|Transfer window|Pitch invasion|Mexican wave|Season ticket|" +
      "Olympic torch|Marching band|Handball|Lacrosse|Taekwondo|Hammer throw|Decathlon|Bodybuilding|Spinning class|" +
      "Aerobics|Speed skating|Figure skating|Ski jumping|Rally driving|Motorbike racing|Showjumping|BMX|Parkour|" +
      "Cross-stitch|Home brewing|Salsa dancing|Pub quiz|Bridge|Backgammon|Monopoly|Scrabble|Cluedo|Jenga|" +
      "Basket weaving|Podcasting|Cosplay|Pickleball|Padel|Bowling green|Crown green bowls|Shove ha'penny|Pitch and putt",

    random: "Traffic jam|Bank holiday|Cup of tea|Fish and chips|Sunday roast|Full English breakfast|Chip shop|Karaoke night|" +
      "Stag do|Hen party|Wedding speech|Job interview|Driving test|School reunion|Christmas jumper|Boxing Day sales|" +
      "Black Friday|Jumble sale|Car boot sale|Village fete|Garden party|Street party|Tea dance|Bingo|" +
      "Fish finger sandwich|Bacon sandwich|Toad in the hole|Yorkshire pudding|Cornish pasty|Scotch egg|Pork pie|" +
      "Crumpet|Marmite|Bubble and squeak|Black pudding|Jaffa Cake|Hobnob|Custard cream|Digestive biscuit|" +
      "Victoria sponge|Sticky toffee pudding|Trifle|Spotted dick|Mushy peas|Ploughman's lunch|Shepherd's pie|" +
      "Cheese on toast|Beans on toast|Mince pie|Christmas pudding|Brussels sprouts|Roast potato|Gravy|Pickled onion|" +
      "Salt and vinegar|Deja vu|Daylight saving|Jet lag|Writer's block|Stage fright|Peer pressure|Midlife crisis|" +
      "Wishful thinking|Spring cleaning|New Year's resolution|Rush hour|Lost property|Fingers crossed|Red tape|" +
      "Cold feet|Elephant in the room|Piece of cake|Butterflies in the stomach|Raining cats and dogs|" +
      "Spilling the beans|Break a leg|Under the weather|Back to square one|Barking up the wrong tree|" +
      "Let the cat out of the bag|Once in a blue moon|Bite the bullet|Cost an arm and a leg|Hit the hay|" +
      "Sleeping like a log|Chip on your shoulder|Bee's knees|Cat's pyjamas|Gobsmacked|Flabbergasted|Hullabaloo|" +
      "Kerfuffle|Shenanigans|Bamboozled|Discombobulated|Pandemonium|Rigmarole|Skedaddle|Whatchamacallit|Thingamajig|" +
      "Hocus pocus|Abracadabra|Rock paper scissors|Hide and seek|Musical chairs|Pass the parcel|" +
      "Pin the tail on the donkey|Simon says|Eye spy|Twister|Pictionary|Charades|Dominoes|Snakes and ladders|" +
      "Tiddlywinks|Conkers|Tug of love|Sibling rivalry|Beginner's luck|Fancy dress|Surprise party|Lucky dip|Raffle|" +
      "Tombola|Treasure hunt|Egg and spoon race|Three-legged race|Sack race|Sports day|Nativity play|School disco|" +
      "Bake sale|Small talk|Cold shoulder|Cat nap|Bucket list|White lie|Honeymoon|Christening|Graduation|Cold call|" +
      "Power cut|Boxing Day|Bonfire Night|Pancake Day|April Fools|New Year's Eve|Time capsule|Message in a bottle|" +
      "Wishing well|Four-leaf clover|Black cat|Broken mirror|Lucky charm|Wild goose chase|Red herring|Cold turkey|" +
      "Brainwave|Sick day|Early bird|Night owl|Couch potato|Back seat driver|Wallflower|Social media|Group chat|Selfie|" +
      "Spoiler alert|Binge watching|Fake news|Hangover|Pins and needles|Goosebumps|Butterflies|Sweet tooth|" +
      "Green fingers|Two left feet|Butterfingers|Chatterbox|Penny pincher|Daredevil|Know-it-all|Show-off|Bargain|" +
      "Jackpot|Lottery ticket|Scratch card|Charity shop|Garage sale|Fete|Village green|Maypole|Bunting|Marquee|" +
      "Confetti|Fireworks|Sparkler|Streamers|Party popper|Open mic|Encore|Standing ovation|Red carpet|Paparazzi|" +
      "Autograph|Fan club|Catchphrase|Theme tune|Jingle|Slogan|Billboard|Flyer",

    world: "Eiffel Tower|Big Ben|Statue of Liberty|Great Wall of China|Taj Mahal|Colosseum|Sydney Opera House|Grand Canyon|" +
      "Mount Everest|Niagara Falls|Stonehenge|Tower Bridge|Buckingham Palace|Loch Ness|Hadrian's Wall|Giant's Causeway|" +
      "Snowdonia|Lake District|Cornwall|Blackpool Tower|Edinburgh Castle|Machu Picchu|Pyramids of Giza|" +
      "Leaning Tower of Pisa|Golden Gate Bridge|Hollywood sign|Times Square|Empire State Building|Mount Rushmore|" +
      "Sagrada Familia|Acropolis|Brandenburg Gate|Red Square|Forbidden City|Angkor Wat|Petra|Burj Khalifa|Sphinx|" +
      "Great Barrier Reef|Uluru|Australia|Brazil|Canada|Egypt|France|Germany|India|Italy|Japan|Kenya|Mexico|" +
      "New Zealand|Norway|Peru|Russia|Spain|Switzerland|Thailand|Turkey|Iceland|Greenland|Madagascar|Argentina|Jamaica|" +
      "Cuba|Morocco|Greece|Portugal|Ireland|Scotland|Wales|Poland|Sweden|Finland|Denmark|Netherlands|Belgium|Austria|" +
      "Vietnam|Singapore|Malaysia|Indonesia|Philippines|South Africa|Nigeria|Ghana|Tanzania|Ethiopia|Chile|Colombia|" +
      "China|Pakistan|Nepal|Sri Lanka|Israel|London|Paris|Rome|Venice|Amsterdam|Berlin|Barcelona|Madrid|Lisbon|Vienna|" +
      "Prague|Budapest|Athens|Istanbul|Dubai|Cairo|Moscow|Beijing|Tokyo|Hong Kong|Bangkok|Sydney|Melbourne|New York|" +
      "Los Angeles|Las Vegas|Chicago|Miami|Toronto|Rio de Janeiro|Buenos Aires|Havana|Manchester|Liverpool|Birmingham|" +
      "Glasgow|Cardiff|Belfast|Edinburgh|Brighton|Bath|Oxford|Cambridge|York|Newcastle|Leeds|Bristol|Sahara Desert|" +
      "Amazon rainforest|Himalayas|Alps|Atlantic Ocean|Pacific Ocean|North Pole|South Pole|Antarctica|Dead Sea|" +
      "River Nile|River Thames|Panama Canal|English Channel|Channel Tunnel|Equator|Bermuda Triangle|Mediterranean|" +
      "Caribbean|Outback|Serengeti|Fjord|Archipelago|Peninsula|Continent|Time zone|Passport control|Airport lounge|" +
      "Duty free|Cruise ship|Youth hostel|Campsite|Caravan park|Seaside pier|Amusement arcade|Boarding house|" +
      "Bed and breakfast|All-inclusive resort|Package holiday|Round the world trip",

    food: "Lasagne|Spaghetti bolognese|Chicken tikka masala|Cottage pie|Bangers and mash|Beef Wellington|Haggis|" +
      "Welsh rarebit|Kedgeree|Eton mess|Jam roly-poly|Bakewell tart|Scone|Hot cross bun|Battenberg cake|Pavlova|" +
      "Cheesecake|Apple crumble|Banoffee pie|Tiramisu|Profiterole|Eclair|Croissant|Baguette|Crepe|Waffle|Sushi|Ramen|" +
      "Pad Thai|Biryani|Poppadom|Naan bread|Samosa|Onion bhaji|Kebab|Falafel|Hummus|Paella|Tapas|Gazpacho|Moussaka|" +
      "Souvlaki|Tzatziki|Taco|Burrito|Nachos|Guacamole|Fajitas|Chilli con carne|Hot dog|Hamburger|Cheeseburger|" +
      "Garlic bread|Risotto|Gnocchi|Carbonara|Pesto|Mozzarella|Parmesan|Cheddar|Stilton|Brie|Camembert|Halloumi|Feta|" +
      "Baked beans|Marmalade|Peanut butter|Honey|Maple syrup|Mint sauce|Ketchup|Brown sauce|Mayonnaise|Mustard|Gherkin|" +
      "Olives|Avocado|Asparagus|Artichoke|Aubergine|Courgette|Parsnip|Cauliflower cheese|Roast potatoes|Mashed potato|" +
      "Latte|Cappuccino|Espresso|Hot chocolate|Milkshake|Smoothie|Orange juice|Lemonade|Ginger beer|Cola|Cider|Lager|" +
      "Real ale|Stout|Prosecco|Champagne|Red wine|White wine|Sangria|Gin and tonic|Pimm's|Mojito|Margarita|Cocktail|" +
      "Whisky|Brandy|Vodka|Rum|Tequila|Mulled wine|Sherry|Port|Bubble tea|Iced tea|Sparkling water|Pint of bitter|" +
      "Cup of coffee|Builder's tea|Ice lolly|Sherbet dip|Candy floss|Toffee apple|Stick of rock|Fudge|Nougat|Liquorice|" +
      "Marshmallow|Pick and mix|Wine gums|Jelly babies|Mars bar|Kit Kat|Dairy Milk|Toblerone|Pot Noodle|Cornflakes|" +
      "Porridge|Muesli|Full fry-up|Eggs Benedict|Omelette|Scrambled eggs|Poached egg|Boiled egg and soldiers|" +
      "Chip butty|Jacket potato|Ham and pineapple pizza|Prawn cocktail|Sausage roll|Pasty|Doner kebab|Chinese takeaway|" +
      "Indian takeaway",

    telly: "Only Fools and Horses|Fawlty Towers|Dad's Army|Downton Abbey|Strictly Come Dancing|Bake Off|Love Island|" +
      "Gogglebox|EastEnders|Coronation Street|Doctor Who|Sherlock|Peaky Blinders|The Crown|Line of Duty|" +
      "Gavin and Stacey|The Office|Friends|Seinfeld|Game of Thrones|Breaking Bad|Stranger Things|The Simpsons|Top Gear|" +
      "Match of the Day|Blue Planet|Antiques Roadshow|Countdown|Pointless|The Chase|Who Wants to Be a Millionaire|" +
      "A Question of Sport|Have I Got News for You|Taskmaster|Mock the Week|Britain's Got Talent|The X Factor|" +
      "I'm a Celebrity|Big Brother|MasterChef|Come Dine with Me|Location Location Location|Grand Designs|" +
      "Cash in the Attic|Deal or No Deal|Blind Date|Top of the Pops|Blue Peter|Newsround|Grange Hill|Neighbours|" +
      "Home and Away|Emmerdale|Hollyoaks|Casualty|Holby City|The Bill|Midsomer Murders|Inspector Morse|Luther|" +
      "Bodyguard|Happy Valley|Fleabag|The Inbetweeners|Peep Show|Father Ted|Black Books|The IT Crowd|Red Dwarf|" +
      "Open All Hours|Last of the Summer Wine|Keeping Up Appearances|One Foot in the Grave|Yes Minister|Titanic|Jaws|" +
      "Star Wars|Jurassic Park|The Lion King|Frozen|Toy Story|Finding Nemo|The Godfather|Pulp Fiction|Forrest Gump|" +
      "Top Gun|Ghostbusters|Back to the Future|Gladiator|Braveheart|Notting Hill|Love Actually|" +
      "Four Weddings and a Funeral|Bridget Jones's Diary|Mamma Mia|Grease|Dirty Dancing|The Sound of Music|Home Alone|" +
      "Mrs Doubtfire|Die Hard|Alien|The Matrix|Inception|Avatar|The Avengers|Black Panther|Barbie|Skyfall|" +
      "Casino Royale|Goldfinger|The Great Escape|The Italian Job|Life of Brian|Trainspotting|Billy Elliot|" +
      "The Full Monty|Shaun of the Dead|Paddington 2|Soap opera|Sitcom|Cliffhanger|Box set|Reality show|Game show|" +
      "Quiz show|Chat show|Talent show|Cookery show|Panel show|Period drama|Crime drama|Costume drama|Documentary|" +
      "Cartoon|Pantomime|Musical|Western|Horror film|Rom-com|Disaster movie|Spy film|Silent film|Black and white film|" +
      "Blockbuster|Sequel|Remake|Trailer|Director's cut|Plot twist|Happy ending|Cameo|Stunt double|Film premiere|Oscar|" +
      "Bafta|Credits|Subtitles|Dubbing|Voiceover|Green screen|Special effects|Clapperboard|Popcorn|Drive-in cinema|" +
      "Multiplex"
  },
  kids: {
    object: "Teddy bear|Ball|Spoon|Cup|Plate|Chair|Table|Bed|Door|Window|Clock|Phone|Television|Book|Pencil|Crayon|Scissors|" +
      "Glue|Paintbrush|Backpack|Shoes|Socks|Hat|Coat|Gloves|Scarf|Umbrella|Toothbrush|Soap|Towel|Bath|Toilet|Mirror|" +
      "Brush|Comb|Balloon|Kite|Doll|Lego brick|Jigsaw|Drum|Whistle|Trumpet|Torch|Key|Lamp|Candle|Fork|Knife|Bucket|" +
      "Spade|Swing|Slide|Bike|Scooter|Train|Bus|Car|Lorry|Aeroplane|Helicopter|Rocket|Boat|Ship|Digger|Tractor|" +
      "Fire engine|Police car|Ambulance|Wheelbarrow|Ladder|Hammer|Pillow|Blanket|Slippers|Pyjamas|Birthday cake|" +
      "Present|Party hat|Crown|Magic wand|Treasure chest|Telescope|Camera|Computer|Football|Tent|Piggy bank|" +
      "Bubble wand|Rubber duck|Football boots|Raincoat|Wellies|Lunchbox|Pencil case|Sandwich box|Toothpaste|Sponge|" +
      "Bubble bath|Rubber|Ruler|Stapler|Sticker|Marker pen|Paper plane|Paper hat|Sand timer|Trampoline|Skipping rope|" +
      "Wheelie bin|Washing basket|Sofa|Television remote|Duvet|Cushion|Rug|Curtains|Lamp shade|Night light|Teapot|" +
      "Kettle|Toaster|Frying pan|Saucepan|Rolling pin|Biscuit tin|Cookie cutter|Apron|Oven glove|Bin|Broom|Mop|" +
      "Watering can|Hosepipe|Lawnmower|Flowerpot|Bird feeder|Snow globe|Christmas tree|Stocking|Christmas cracker|" +
      "Easter egg|Pumpkin lantern|Magnifying glass|Binoculars|Compass|Map|Suitcase|Passport|Sunglasses|Sun hat|" +
      "Flip flops|Armbands|Swimming costume|Deckchair|Windmill toy|Spinning top|Yo-yo|Rattle|Dummy|Baby bottle|" +
      "Pushchair|Nappy|High chair|Cot|Mobile|Music box|Xylophone|Tambourine|Recorder|Guitar|Piano|Microphone|" +
      "Headphones|Tablet|Remote control car|Walkie talkie|Battery",

    person: "Teacher|Doctor|Nurse|Dentist|Firefighter|Police officer|Postman|Farmer|Chef|Baker|Builder|Pilot|Astronaut|" +
      "Pirate|Princess|Prince|King|Queen|Knight|Fairy|Witch|Wizard|Giant|Clown|Superhero|Robot|Ghost|Mummy|Dad|Grandma|" +
      "Grandad|Baby|Santa Claus|Elf|Snowman|Cinderella|Snow White|Peter Pan|Peppa Pig|George Pig|Bluey|Paddington|" +
      "Spider-Man|Batman|Superman|Elsa|Anna|Woody|Buzz Lightyear|Shrek|SpongeBob|Winnie the Pooh|Tigger|Wallace|" +
      "Gruffalo|Mr Tumble|Bob the Builder|Fireman Sam|Postman Pat|Thomas the Tank Engine|Harry Potter|Robin Hood|" +
      "Goldilocks|Little Red Riding Hood|Humpty Dumpty|Little Bo Peep|Dragon|Mermaid|Cowboy|Scarecrow|Bus driver|" +
      "Lollipop lady|Vet|Zookeeper|Magician|Dancer|Footballer|Swimmer|Painter|Singer|Hairdresser|Window cleaner|" +
      "Lifeguard|Referee|Uncle|Aunty|Cousin|Brother|Sister|Best friend|Neighbour|Babysitter|Head teacher|Lollipop man|" +
      "Taxi driver|Train driver|Captain|Sailor|Fisherman|Gardener|Plumber|Electrician|Mechanic|Cleaner|Shopkeeper|" +
      "Cashier|Waiter|Librarian|Artist|Photographer|Musician|Actor|Acrobat|Gymnast|Runner|Skier|Pirate captain|" +
      "Fairy godmother|Genie|Troll|Ogre|Unicorn|Iron Man|Hulk|Captain America|Wonder Woman|Mario|Luigi|Sonic|Pikachu|" +
      "Dora|Mickey Mouse|Minnie Mouse|Donald Duck|Goofy|Pluto|Olaf|Moana|Simba|Nemo|Dory|Bingo|Ben and Holly|" +
      "Hey Duggee|Paw Patrol|Chase|Marshall|Pocoyo|Teletubbies|Tinky Winky|Mr Men|Mr Bump|Julia Donaldson|Roald Dahl|" +
      "Matilda|Charlie Bucket|The BFG|David Walliams",

    action: "Jumping|Hopping|Skipping|Running|Walking|Crawling|Dancing|Singing|Clapping|Waving|Sleeping|Yawning|Sneezing|" +
      "Laughing|Crying|Smiling|Eating|Drinking|Brushing teeth|Washing hands|Having a bath|Getting dressed|" +
      "Putting on shoes|Reading a book|Drawing|Painting|Colouring in|Cutting with scissors|Building a tower|" +
      "Kicking a ball|Throwing a ball|Catching a ball|Riding a bike|Swimming|Splashing|Paddling|Digging|Climbing|" +
      "Sliding|Swinging|Blowing bubbles|Blowing up a balloon|Flying a kite|Playing hide and seek|Playing the drums|" +
      "Playing the piano|Cooking|Baking a cake|Stirring|Pouring|Planting a seed|Watering flowers|Feeding a baby|" +
      "Walking the dog|Stroking a cat|Waking up|Brushing hair|Tying shoes|Opening a present|Blowing out candles|" +
      "Making a snowman|Throwing snowballs|Building a sandcastle|Eating ice cream|Peeling a banana|Licking a lolly|" +
      "Whispering|Shouting|Tiptoeing|Stomping|Marching|Spinning|Rolling|Falling over|Hugging|Pointing|Winking|Nodding|" +
      "Shaking your head|Flapping like a bird|Roaring like a lion|Hiccuping|Snoring|Tickling|Giggling|Counting|" +
      "Whistling|Slithering like a snake|Eating spaghetti|Eating soup|Drinking from a straw|Blowing on hot food|" +
      "Licking a spoon|Peeling an orange|Cracking an egg|Making toast|Pouring cereal|Setting the table|Washing up|" +
      "Drying dishes|Sweeping|Mopping|Making the bed|Tidying up|Folding clothes|Putting on a coat|Doing up buttons|" +
      "Zipping a zip|Wearing a hat|Washing your face|Combing hair|Taking a bath|Splashing in puddles|Jumping in leaves|" +
      "Raking leaves|Picking apples|Picking flowers|Climbing a tree|Building a den|Playing in the sand|" +
      "Playing in the snow|Skating|Skiing|Sledging|Fishing|Rowing|Sailing|Paddling in the sea|Surfing|Diving|" +
      "Doing a handstand|Doing a cartwheel|Doing a forward roll|Doing the splits|Doing a puzzle|Playing cards|" +
      "Playing a board game|Playing tag|Playing football|Playing tennis|Playing cricket|Playing the guitar|" +
      "Playing the trumpet|Conducting|Marching like a soldier|Walking like a robot|Moving like a monkey|" +
      "Hopping like a bunny|Waddling like a penguin|Buzzing like a bee|Swimming like a fish|Stomping like an elephant|" +
      "Sneaking like a cat|Howling like a wolf|Growling like a bear|Stretching|Rubbing your tummy|Patting your head|" +
      "Waving goodbye|Blowing a kiss|Shaking hands|Clapping hands|Stamping feet",

    nature: "Dog|Cat|Rabbit|Hamster|Goldfish|Horse|Cow|Pig|Sheep|Chicken|Duck|Goose|Turkey|Donkey|Goat|Frog|Snail|Worm|" +
      "Spider|Bee|Butterfly|Ladybird|Ant|Caterpillar|Fish|Shark|Whale|Dolphin|Octopus|Crab|Turtle|Penguin|Owl|Parrot|" +
      "Robin|Eagle|Lion|Tiger|Elephant|Giraffe|Monkey|Zebra|Hippo|Crocodile|Snake|Kangaroo|Panda|Polar bear|Bear|Fox|" +
      "Squirrel|Hedgehog|Mouse|Bat|Dinosaur|Tree|Flower|Grass|Leaf|Apple tree|Sunflower|Mushroom|Rain|Snow|Wind|Sun|" +
      "Moon|Star|Cloud|Rainbow|Thunder|Lightning|Puddle|Mud|River|Sea|Beach|Mountain|Hill|Island|Waterfall|Volcano|" +
      "Cave|Forest|Garden|Pond|Nest|Egg|Seed|Puppy|Kitten|Pony|Lamb|Calf|Piglet|Chick|Duckling|Tadpole|Dragonfly|" +
      "Grasshopper|Wasp|Fly|Mosquito|Spider web|Bee hive|Ant hill|Bird|Blue tit|Sparrow|Pigeon|Seagull|Swan|Flamingo|" +
      "Peacock|Toucan|Pelican|Puffin|Ostrich|Gorilla|Chimpanzee|Orangutan|Sloth|Koala|Camel|Llama|Rhino|Cheetah|" +
      "Leopard|Wolf|Deer|Moose|Reindeer|Seal|Walrus|Starfish|Jellyfish|Seahorse|Clownfish|Stingray|Lobster|Tortoise|" +
      "Lizard|Chameleon|Gecko|Iguana|Oak tree|Palm tree|Daisy|Tulip|Rose|Poppy|Dandelion|Cactus|Acorn|Conker|Pine cone|" +
      "Strawberry plant|Pumpkin patch|Autumn leaves|Rainstorm|Fog|Frost|Icicle|Snowflake|Hailstones|Tornado|" +
      "Shooting star|Planet|Sunset|Sunrise",

    sport: "Cycling|Hopscotch|Leapfrog|Musical chairs|Roller skates|Skateboard|Ice skating|Gymnastics|Ballet|Karate|Tennis|" +
      "Basketball|Rugby|Golf|Bowling|Archery|Horse riding|Kite flying|Sandcastle|Rock pool|Bouncy castle|Goal|Penalty|" +
      "Trophy|Medal|Winner|Lego|Jigsaw puzzle|Colouring|Play dough|Dressing up|Treasure hunt|Piggyback|Cartwheel|" +
      "Handstand|Somersault|Hula hoop|Marbles|Conkers|Board game|Snakes and ladders|Draughts|Chess|Snap|" +
      "Pin the tail on the donkey|Duck duck goose|Charades|I spy|Water fight|Paddling pool|Sprinkler|Bike ride|" +
      "Stabilisers|Goggles|Cricket|Baseball|Badminton|Table tennis|Swimming race|Sports day|Egg and spoon race|" +
      "Sack race|Tug of war|Three-legged race|Relay race|Football match|Rock climbing|Camping|Den building|" +
      "Magic tricks|Pottery|Gardening|Bird watching|Stickers|Colouring book|Sandpit|Seesaw|Monkey bars|Climbing frame|" +
      "Football pitch|Goalpost|Cheerleading|Pom-poms|Cycling helmet|Swimming cap|Swimming lesson|PE lesson|" +
      "Football practice|Football sticker album|Bouncy ball|Skipping song|Puppet show|Baking cakes|Building blocks|" +
      "Train set|Toy cars|Pogo stick|Space hopper|Frisbee|Beach ball|Lollipop race|Dance class|Football team|Hockey|" +
      "Netball|Volleyball|Boxing|Judo|Canoeing|Long jump|High jump|Hurdles|Javelin|Pole vault|Marathon|Cycling race|" +
      "Horse racing|Ice hockey|Snowboarding|Scuba diving|Snorkelling|Roller disco|Scooting|Rope swing|Tree climbing|" +
      "Hide and seek|Dominoes|Dot to dot|Origami|Knitting|Baking|Model making|Magic show|Karaoke|Talent show|" +
      "Dance party|Ballet class|Piano lesson|Music lesson|Drama club|Football club|Brownies|Cubs|Scouts|Swimming gala|" +
      "Obstacle course|Water slide|Wave pool|Go karting|Mini golf|Crazy golf|Fishing trip|Camping trip|Picnic|Barbecue|" +
      "Bonfire|Fireworks|Sparklers|Bouncy slide|Ball pit|Soft play|Pottery painting|Cookery class|Nature walk|" +
      "Scavenger hunt",

    random: "Pizza|Chips|Ice cream|Chocolate|Sweets|Biscuit|Cake|Sandwich|Spaghetti|Pancakes|Fish fingers|Sausage|Banana|" +
      "Apple|Orange|Strawberry|Grapes|Carrot|Broccoli|Potato|Cheese|Milk|Toast|Cereal|Popcorn|Lollipop|Jelly|Custard|" +
      "Tag|Musical statues|Simon says|Pass the parcel|Bedtime|Bath time|Story time|Playtime|Birthday|Surprise|Secret|" +
      "Magic trick|Joke|Dream|Nightmare|Hiccups|Tickle|Giggle|Bubble|Shadow|Echo|Mess|Noise|Quiet|Fast|Slow|Hot|Cold|" +
      "Big|Small|Tall|Short|Happy|Sad|Angry|Scared|Sleepy|Hungry|Thirsty|Dizzy|Sunny day|Rainy day|Snowy day|Windy day|" +
      "Sleepover|Teddy bears picnic|Tooth fairy|Wish|Lucky dip|Fancy dress|Magic carpet|Burger|Hot dog|Sausage roll|" +
      "Soup|Jam|Honey|Peanut butter|Pasta|Rice|Noodles|Beans on toast|Bacon|Yoghurt|Smoothie|Milkshake|Juice|Lemonade|" +
      "Hot chocolate|Muffin|Cupcake|Doughnut|Pie|Crisps|Raisins|Pear|Peach|Melon|Pineapple|Coconut|Lemon|Cherry|Tomato|" +
      "Cucumber|Sweetcorn|Peas|Pumpkin|Park|Zoo|Farm|Seaside|Playground|School|Library|Shop|Supermarket|Airport|" +
      "Station|Cinema|Museum|Castle|Holiday|Birthday party|Treasure|Adventure|Magic|Mystery|Cuddle|Kiss|Hug|High five|" +
      "Brave|Kind|Funny|Clever|Silly|Loud|Messy|Sticky|Squishy|Fluffy|Spiky|Bouncy|Wobbly|Shiny|Sparkly",

    world: "London|Paris|New York|Africa|Asia|Europe|America|Australia|Antarctica|China|Japan|India|Egypt|France|Spain|" +
      "Italy|Scotland|Wales|Ireland|England|Big Ben|Tower Bridge|Buckingham Palace|Eiffel Tower|Statue of Liberty|" +
      "Great Wall of China|Pyramids|Leaning Tower of Pisa|Sydney Opera House|Taj Mahal|Disneyland|Mount Everest|" +
      "Niagara Falls|Grand Canyon|Loch Ness|North Pole|South Pole|Equator|Desert|Jungle|Rainforest|Savannah|Arctic|" +
      "Ocean|Lake|Valley|Coast|Harbour|Lighthouse|Pier|Bridge|Tunnel|Motorway|Railway|Seaport|Palace|Cathedral|Church|" +
      "Mosque|Temple|Windmill|Village|Town|City|Capital|Country|Planet Earth|The Moon|Mars|Rocket launch|Space station|" +
      "Aquarium|Safari park|Theme park|Funfair|Circus|Seaside town|Holiday camp|Treehouse|Igloo|Tepee|Hotel|Hospital|" +
      "Fire station|Police station|Post office|Bakery|Butcher|Toy shop|Sweet shop|Pet shop|Garden centre|Hotel room|" +
      "Fairground|Skate park|Swimming baths|Sports centre|Bowling alley|Ice rink|Sandy beach|Harbour wall|Seaside pier|" +
      "Donkey ride|Ferris wheel|Roller coaster|Haunted house|Fairy castle|Witch's cottage|Pirate ship|Desert island|" +
      "Treasure island|Gingerbread house|Magic forest|Enchanted wood|Rainbow's end|Moonbase|Alien planet|Spaceship|" +
      "Time machine|Submarine|Bus stop|Zebra crossing|Traffic lights|Roundabout|Petrol station|Car park|Car wash|Barn|" +
      "Stable|Hen house|Pigsty|Allotment|Greenhouse|Shed|Tree stump|Hill top|Meadow|Stream|Duck pond|Sand dune",

    food: "Pizza slice|Macaroni cheese|Fish and chips|Chicken nuggets|Sausages|Mashed potato|Roast dinner|Baked beans|" +
      "Fried egg|Boiled egg|Scrambled eggs|Cheese sandwich|Jam sandwich|Peanut butter sandwich|Toast and jam|Porridge|" +
      "Cornflakes|Pancake|Waffle|Croissant|Bagel|Pitta bread|Wrap|Taco|Pasta bake|Lasagne|Curry|Rice and peas|" +
      "Noodle soup|Tomato soup|Sushi|Burger and chips|Sausage in a bun|Jacket potato|Cheesy chips|Pie and mash|" +
      "Sunday lunch|Gravy|Raspberry|Blueberry|Watermelon|Kiwi|Mango|Lettuce|Cauliflower|Sweet potato|Butter|" +
      "Orange juice|Apple juice|Water|Squash|Candyfloss|Ice lolly|Ice cream cone|Sundae|Chocolate bar|" +
      "Chocolate biscuit|Gingerbread man|Sticky bun|Marshmallow|Chewing gum|Toffee|Spaghetti hoops|Chicken drumstick|" +
      "Turkey dinner|Yorkshire pudding|Roast potato|Carrot sticks|Cheese strings|Fruit salad|Banana milkshake|" +
      "Rice pudding|Jelly and ice cream|Angel Delight|Cheese toastie|Chicken sandwich|Ham sandwich|Egg sandwich|" +
      "Fish pie|Pepperoni|Meatballs|Chicken curry|Egg fried rice|Prawn crackers|Fortune cookie|Spring roll|Pasta salad|" +
      "Salad|Sausage and mash|Chocolate cake|Carrot cake|Flapjack|Rice crispy cake|Brownie|Cookie|Shortbread|" +
      "Gingerbread|Iced bun|Jam tart|Apple pie|Strawberry jam|Plum|Grapefruit|Satsuma|Clementine|Blackberry|Kiwi fruit|" +
      "Avocado|Bread|Egg and soldiers|Crumpet|Fairy cake|Fizzy drink|Cup of tea|Cup of milk|Hot cross bun|Mince pie|" +
      "Christmas pudding|Candy cane|Chocolate coins|Halloween sweets|Toffee apple|Sherbet|Fruit pastilles|Jelly beans|" +
      "Gummy bears",

    telly: "Octonauts|Wallace and Gromit|Shaun the Sheep|Scooby Doo|Tom and Jerry|Pokemon|Toy Story|Frozen|Finding Nemo|" +
      "The Lion King|Encanto|Cars|Monsters Inc|Up|Despicable Me|Minions|Kung Fu Panda|Madagascar|Ice Age|Star Wars|" +
      "Mary Poppins|Aladdin|Beauty and the Beast|The Little Mermaid|The Jungle Book|Dumbo|Bambi|101 Dalmatians|" +
      "Pinocchio|Alice in Wonderland|Cartoon|Film|Film star|Pantomime|Remote control|Screen|Channel|Bedtime story|" +
      "Storybook|Audiobook|Theme tune|Sing-along|Dance routine|Quiz show|Game show|Bing|Numberblocks|Alphablocks|" +
      "Sarah and Duck|Go Jetters|Blaze and the Monster Machines|In the Night Garden|Iggle Piggle|Makka Pakka|" +
      "Upsy Daisy|Tweenies|Balamory|Pingu|Bagpuss|Mr Benn|Rupert Bear|Danger Mouse|Horrid Henry|Dennis the Menace|" +
      "Tracy Beaker|Art Attack|Rugrats|Peter Rabbit|Wombles|Clangers|Magic Roundabout|Noddy|Trolls|Sing|Zootopia|Coco|" +
      "Inside Out|Ratatouille|Tangled|Wall-E|The Incredibles|Big Hero 6|Lilo and Stitch|Mulan|Pocahontas|Hercules|" +
      "Tarzan|Wreck-It Ralph|Sonic the Hedgehog|Super Mario Bros|Chicken Run|Cbeebies|Disney Channel|Netflix|YouTube|" +
      "Video game|Games console|Controller|Minecraft|Roblox|Lego Movie|Tablet game|Cartoon Network|" +
      "Saturday morning telly|Watching a film|Movie night|Cinema trip|Pyjama day|Duvet day|Snuggle on the sofa"
  },
  brainy: {
    object: "Sextant|Astrolabe|Kaleidoscope|Periscope|Barometer|Seismograph|Abacus|Slide rule|Quill|Inkwell|Sundial|" +
      "Spinning wheel|Gyroscope|Pendulum|Prism|Chronometer|Defibrillator|Geiger counter|Bunsen burner|Test tube|" +
      "Petri dish|Centrifuge|Oscilloscope|Transistor|Microchip|Hard drive|Circuit board|Satellite dish|Antenna|" +
      "Morse key|Printing press|Guillotine|Catapult|Crossbow|Longbow|Suit of armour|Chainmail|Portcullis|Drawbridge|" +
      "Sarcophagus|Hourglass|Weathervane|Plumb line|Theodolite|Anemometer|Hygrometer|Barograph|Stethoscope|Scalpel|" +
      "Syringe|Lighthouse lamp|Loom|Spindle|Anvil|Bellows|Cauldron|Chalice|Candelabra|Sceptre|Orb|Gavel|" +
      "Scales of justice|Wax seal|Signet ring|Pocket watch|Fob chain|Monocle|Lorgnette|Snuff box|Tinderbox|" +
      "Flintlock pistol|Cannonball|Telegraph pole|Penny-farthing|Hansom cab|Stagecoach|Sedan chair",

    person: "Archimedes|Pythagoras|Socrates|Plato|Aristotle|Galileo|Copernicus|Johannes Kepler|Nikola Tesla|Michael Faraday|" +
      "James Watt|Louis Pasteur|Alexander Fleming|Edward Jenner|Gregor Mendel|Sigmund Freud|Karl Marx|Adam Smith|" +
      "Machiavelli|Confucius|Cicero|Hannibal|Spartacus|Nero|Caligula|Charlemagne|Saladin|Ivan the Terrible|" +
      "Catherine the Great|Peter the Great|Homer|Dante|Geoffrey Chaucer|John Milton|Leo Tolstoy|Fyodor Dostoevsky|" +
      "Franz Kafka|George Orwell|Ernest Hemingway|Oscar Wilde|Virginia Woolf|Emily Bronte|Thomas Hardy|Lord Byron|" +
      "John Keats|William Wordsworth|Samuel Pepys|Samuel Johnson|Johann Sebastian Bach|George Frideric Handel|" +
      "Antonio Vivaldi|Frederic Chopin|Tchaikovsky|Richard Wagner|Giuseppe Verdi|Giacomo Puccini|Edward Elgar|" +
      "Gustav Holst|Botticelli|Caravaggio|J M W Turner|John Constable|Auguste Rodin|Frida Kahlo|Jackson Pollock|" +
      "Andy Warhol|Marie Curie|Rosalind Franklin|Dmitri Mendeleev|Niels Bohr|Richard Feynman|Carl Sagan",

    action: "Procrastinating|Eavesdropping|Filibustering|Philosophising|Moonlighting|Hibernating|Photosynthesising|" +
      "Fermenting|Evaporating|Hyperventilating|Meditating|Levitating|Hypnotising|Plagiarising|Hobnobbing|Bartering|" +
      "Embezzling|Capitulating|Abdicating|Excavating|Navigating|Orienteering|Deciphering|Cross-examining|Heckling|" +
      "Lobbying|Canvassing|Arbitrating|Auctioning|Gesticulating|Reminiscing|Ruminating|Vacillating|Scrutinising|" +
      "Pontificating|Rehearsing|Improvising|Ad-libbing|Eulogising|Commiserating|Congratulating|Reconciling|Negotiating|" +
      "Mediating|Delegating|Micromanaging|Networking|Multitasking|Daydreaming|Loitering|Meandering|Ambling|Sauntering|" +
      "Strolling|Trudging|Plodding|Sprinting|Scampering|Scurrying|Lumbering|Galloping|Cantering|Trotting|Pirouetting|" +
      "Somersaulting|Abseiling|Zip-lining|Snorkelling|Spelunking",

    nature: "Aardvark|Pangolin|Okapi|Axolotl|Tardigrade|Capybara|Quokka|Echidna|Dugong|Albatross|Cormorant|Kestrel|Osprey|" +
      "Heron|Nightingale|Skylark|Cuckoo|Mangrove|Baobab|Sequoia|Photosynthesis|Pollination|Metamorphosis|Hibernation|" +
      "Migration|Food chain|Ecosystem|Tectonic plates|Magma|Igneous rock|Fossil|Stalagmite|Monsoon|Jet stream|" +
      "Aurora borealis|Solar eclipse|Supermoon|Black hole|Nebula|Supernova|Asteroid belt|Photosphere|Tide pool|Estuary|" +
      "Delta|Glacier|Iceberg|Permafrost|Tundra|Savannah|Steppe|Prairie|Moorland|Heathland|Wetland|Peat bog|Coral atoll|" +
      "Lagoon|Reef shark|Manta ray|Leatherback turtle|Pufferfish|Anglerfish|Giant squid|Electric eel|Mantis shrimp|" +
      "Hermit crab|Sea cucumber|Dung beetle|Stag beetle|Monarch butterfly|Death's-head hawkmoth|Bird of paradise|" +
      "Lyrebird|Secretary bird|Shoebill|Bearded vulture",

    sport: "Pentathlon|Biathlon|Caber toss|Real tennis|Pelota|Kabaddi|Hurling|Gaelic football|Shinty|Rounders|Korfball|" +
      "Sumo wrestling|Cyclo-cross|Steeplechase|Dressage|Eventing|Tiddlywinks|Bog snorkelling|Cheese rolling|" +
      "Wife carrying|Toe wrestling|Campanology|Philately|Numismatics|Taxidermy|Falconry|Beekeeping|Topiary|Bonsai|" +
      "Ikebana|Macrame|Quilting|Decoupage|Lace making|Glass blowing|Blacksmithing|Archery|Kendo|Aikido|Capoeira|" +
      "Tai chi|Fell running|Ultramarathon|Ironman triathlon|Tug of war|Sheepdog trials|Greyhound racing|Pigeon racing|" +
      "Dog agility|Gymkhana|Rodeo|Bull riding|Hot air ballooning|Gliding|Wingsuit flying|Kitesurfing|Freediving|" +
      "Spearfishing|Fly fishing|Coarse fishing|Deep sea fishing|Bouldering|Mountaineering|Caving|Canyoning|" +
      "White water rafting|Dragon boat racing|Sculling|Bandy|Floorball|Ultimate frisbee",

    random: "Procrastination|Nostalgia|Irony|Paradox|Dilemma|Conundrum|Sarcasm|Satire|Metaphor|Simile|Cliche|Oxymoron|" +
      "Palindrome|Anagram|Acronym|Euphemism|Pun|Riddle|Tongue twister|Haiku|Limerick|Sonnet|Fable|Parable|Myth|Legend|" +
      "Folklore|Superstition|Conspiracy|Coincidence|Karma|Fate|Destiny|Utopia|Dystopia|Renaissance|" +
      "Industrial Revolution|Gold rush|Stock market|Inflation|Recession|Interest rate|Mortgage|Pension|Tax return|" +
      "Bankruptcy|Monopoly|Franchise|Brand loyalty|Focus group|Cost of living|Supply and demand|Black market|Barter|" +
      "Currency|Exchange rate|Gold standard|Credit crunch|Loophole|Red tape|Bureaucracy|Referendum|Filibuster|" +
      "Manifesto|Coalition|Landslide|Hung parliament|Constituency|Backbencher",

    world: "Timbuktu|Machu Picchu|Petra|Angkor Wat|Easter Island|Atlantis|Pompeii|Kilimanjaro|Victoria Falls|Lake Titicaca|" +
      "Strait of Gibraltar|Cape Horn|Cape of Good Hope|Bosphorus|Kremlin|Uluru|Tasmania|Patagonia|Siberia|Gobi Desert|" +
      "Kalahari|Atacama|Andes|Rocky Mountains|Urals|Carpathians|Danube|Rhine|Volga|Mekong|Ganges|Yangtze|Mississippi|" +
      "Zambezi|Tigris|Euphrates|Black Sea|Baltic Sea|Caspian Sea|Aegean|Adriatic|Scottish Highlands|Outer Hebrides|" +
      "Isle of Wight|Shetland|Orkney|Cotswolds|Peak District|Yorkshire Dales|Norfolk Broads|Jurassic Coast|" +
      "White Cliffs of Dover|Lands End|John o'Groats|Ben Nevis|Scafell Pike|Snowdon|Vatican City|Monaco|Liechtenstein|" +
      "Luxembourg|Andorra|San Marino|Malta|Cyprus|Mongolia|Kazakhstan|Uzbekistan|Bhutan|Myanmar|Cambodia|Laos|Bolivia|" +
      "Paraguay|Uruguay|Ecuador|Venezuela|Panama|Costa Rica",

    food: "Bouillabaisse|Ratatouille|Cassoulet|Coq au vin|Foie gras|Escargot|Caviar|Truffle|Saffron|Wasabi|Miso soup|" +
      "Tempura|Teriyaki|Kimchi|Dim sum|Peking duck|Chow mein|Laksa|Satay|Rendang|Pho|Tagine|Couscous|Baklava|Shakshuka|" +
      "Cullen skink|Cranachan|Lancashire hotpot|Stargazy pie|Laverbread|Bara brith|Eccles cake|Chelsea bun|Dundee cake|" +
      "Welsh cakes|Clotted cream|Pina colada|Negroni|Old fashioned|Cosmopolitan|Bloody Mary|Martini|Whisky sour|" +
      "Absinthe|Cognac|Sake|Mead|Pomegranate|Quince|Medlar|Kumquat|Lychee|Passion fruit|Dragon fruit|Star fruit|Fennel|" +
      "Kohlrabi|Celeriac|Salsify|Radicchio|Rocket|Watercress|Samphire|Chicory|Pak choi|Okra|Plantain|Cassava|Quinoa|" +
      "Polenta|Bulgur wheat|Semolina|Tapioca|Arrowroot",

    telly: "Citizen Kane|Casablanca|Metropolis|Psycho|Vertigo|Rear Window|The Third Man|Brief Encounter|Lawrence of Arabia|" +
      "A Clockwork Orange|2001 A Space Odyssey|Apocalypse Now|Taxi Driver|Raging Bull|Goodfellas|Schindler's List|" +
      "Seven Samurai|Spirited Away|Pan's Labyrinth|Parasite|The Shining|Blade Runner|The Prisoner|" +
      "Monty Python's Flying Circus|Twin Peaks|The Wire|The Sopranos|Mad Men|Succession|Cracker|Prime Suspect|" +
      "Brideshead Revisited|I Claudius|Boys from the Blackstuff|Our Friends in the North|Tinker Tailor Soldier Spy|" +
      "Rising Damp|Steptoe and Son|The Good Life|Hancock's Half Hour|Blackadder Goes Forth|Sunset Boulevard|" +
      "Some Like It Hot|Singin in the Rain|The Wizard of Oz|Gone with the Wind|On the Waterfront|The Graduate|" +
      "Easy Rider|Chinatown|Jaws|Alien|The Deer Hunter|Gandhi|Chariots of Fire|Platoon|Rain Man|Fargo|Memento|" +
      "Gladiator|The Pianist|No Country for Old Men|There Will Be Blood|Moonlight|Nomadland|Oppenheimer"
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = WORDS_RAW;
