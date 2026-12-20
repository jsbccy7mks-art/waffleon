// Waffle On word lists. Each category is one string, words separated by "|".
// Two packs: "adult" (grown-ups) and "kids" (easier words). Keep every word unique within its pack.
// tests/game.test.js checks the counts and spots duplicates.
var WORDS_RAW = {
  adult: {
    object: "Toaster|Umbrella|Kettle|Wheelbarrow|Stapler|Tin opener|Hairdryer|Colander|Teapot|Ironing board|" +
      "Hot water bottle|Paperclip|Corkscrew|Thermostat|Vacuum cleaner|Lawnmower|Wellington boot|Satnav|Remote control|" +
      "Washing line|Scissors|Torch|Padlock|Compass|Telescope|Trampoline|Snooker cue|Cricket bat|Dartboard|Jigsaw puzzle|" +
      "Deckchair|Bunk bed|Wardrobe|Doormat|Radiator|Light switch|Fire extinguisher|Smoke alarm|Pepper grinder|Rolling pin|" +
      "Whisk|Frying pan|Chopsticks|Tea towel|Sponge|Nail clippers|Tweezers|Razor|Toothbrush|Hairbrush|Sunglasses|Bow tie|" +
      "Handbag|Rucksack|Suitcase|Passport|Wallet|Calculator|Typewriter|Gramophone|Cassette tape|Microwave|Dishwasher|" +
      "Washing machine|Tumble dryer|Fridge magnet|Door knocker|Letterbox|Weather vane|Bird table|Garden gnome|Barbecue|" +
      "Hosepipe|Watering can|Spade|Secateurs|Stepladder|Toolbox|Spirit level|Tape measure|Hammer|Screwdriver|Spanner|" +
      "Power drill|Sandpaper|Paintbrush|Easel|Highlighter|Pencil sharpener|Rubber band|Drawing pin|Sellotape|Bubble wrap|" +
      "Cardboard box|Carrier bag|Piggy bank|Cash machine|Parking meter|Traffic cone|Speed camera|Postbox|Telephone box|" +
      "Street lamp|Park bench|Bus shelter|Turnstile|Escalator|Revolving door|Fire engine|Ambulance|Tractor|Bulldozer|" +
      "Crane|Canal boat|Rowing boat|Hot air balloon|Parachute|Skateboard|Unicycle|Tandem|Pogo stick|Space hopper|" +
      "Roller skates|Ice skates|Surfboard|Snorkel|Wetsuit|Life jacket|Anchor|Binoculars|Magnifying glass|Microscope|" +
      "Stethoscope|Thermometer|Plaster|Bandage|Crutches|Wheelchair|Hearing aid|Contact lens|False teeth|Wig|Lipstick|" +
      "Perfume|Hair straighteners|Curlers|Cufflinks|Top hat|Bowler hat|Flat cap|Bobble hat|Dressing gown|Slippers|" +
      "Pyjamas|Duvet|Pillow|Alarm clock|Cuckoo clock|Grandfather clock|Hourglass|Sundial|Egg timer|Stopwatch|Metronome|" +
      "Kazoo|Bagpipes|Accordion|Tambourine|Typewriter ribbon|Safety pin|Thimble|Pin cushion|Sewing machine|Spinning wheel",

    person: "Sherlock Holmes|Mary Poppins|Paddington Bear|Winston Churchill|Queen Victoria|Henry the Eighth|" +
      "William Shakespeare|Charles Dickens|Jane Austen|Isaac Newton|Albert Einstein|Charles Darwin|Florence Nightingale|" +
      "Captain Cook|Robin Hood|King Arthur|Merlin|Dick Turpin|Guy Fawkes|Boudicca|Julius Caesar|Cleopatra|Napoleon|" +
      "Leonardo da Vinci|Mozart|Beethoven|Elvis Presley|David Bowie|Freddie Mercury|Paul McCartney|Adele|Ed Sheeran|" +
      "Taylor Swift|Beyonce|Elton John|Kylie Minogue|Cliff Richard|Tom Jones|Dolly Parton|David Attenborough|Delia Smith|" +
      "Mary Berry|Gordon Ramsay|Jamie Oliver|Paul Hollywood|Rowan Atkinson|Mr Bean|Del Boy|Basil Fawlty|Blackadder|" +
      "Captain Mainwaring|Hyacinth Bucket|Father Christmas|Tooth Fairy|Easter Bunny|Superman|Batman|Spider-Man|" +
      "Wonder Woman|Harry Potter|Hermione Granger|Gandalf|Frodo|Darth Vader|Yoda|James Bond|Indiana Jones|Willy Wonka|" +
      "Cruella de Vil|Peter Pan|Captain Hook|Cinderella|Snow White|Little Red Riding Hood|Goldilocks|Humpty Dumpty|" +
      "Bob the Builder|Postman Pat|Fireman Sam|Wallace and Gromit|Shaun the Sheep|Peppa Pig|Lionel Messi|" +
      "Cristiano Ronaldo|David Beckham|Usain Bolt|Mo Farah|Serena Williams|Andy Murray|Lewis Hamilton|Ian Botham|" +
      "Tiger Woods|Muhammad Ali|Jessica Ennis|Tom Daley|Bobby Moore|Gary Lineker|Wayne Rooney|Harry Kane|" +
      "Jonny Wilkinson|Steve Redgrave|Roger Federer|Nelson Mandela|Mahatma Gandhi|Martin Luther King|Rosa Parks|" +
      "Marie Curie|Ada Lovelace|Alan Turing|Stephen Hawking|Neil Armstrong|Buzz Aldrin|Tim Berners-Lee|Steve Jobs|" +
      "Bill Gates|Walt Disney|Charlie Chaplin|Laurel and Hardy|Marilyn Monroe|Audrey Hepburn|Tom Hanks|Meryl Streep|" +
      "Julia Roberts|Judi Dench|Ian McKellen|Hugh Grant|Colin Firth|Ant and Dec|Holly Willoughby|Graham Norton|" +
      "Bruce Forsyth|Eric Morecambe|The Two Ronnies|Billy Connolly|Lenny Henry|Victoria Wood|Joanna Lumley|Dawn French|" +
      "Michael McIntyre|Terry Wogan|Noel Edmonds|Cilla Black|Vera Lynn|Nigella Lawson|Princess Diana|Prince William|" +
      "Dentist|Plumber|Vicar|Milkman|Lollipop lady|Traffic warden|Lifeguard|Referee|Hairdresser|Window cleaner|Binman|" +
      "Chimney sweep|Auctioneer|Ballerina|Pirate|Cowboy|Knight|Wizard|Mermaid|Vampire|Zombie|Scarecrow|Pharaoh|Viking|" +
      "Roman soldier|Highwayman|Town crier|Beefeater|Morris dancer|Magician|Ringmaster|Detective|Spy|Burglar|Astronaut",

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
      "Strumming a guitar|Singing karaoke|Beatboxing|Busking|Applauding|Saluting|Winking|Shrugging|Tiptoeing|" +
      "Marching|Limping|Stumbling|Tripping over|Slipping on a banana skin|Sliding down a banister|Climbing a tree|" +
      "Falling asleep|Flossing|Gargling|Shaving|Putting on make-up|Blow-drying hair|Getting a haircut|Tying a tie|" +
      "Tying shoelaces|Doing up buttons|Zipping a coat|Texting|Taking a selfie|Video calling|Typing|Posting a letter|" +
      "Reading a map|Parallel parking|Changing a tyre|Hitchhiking|Queueing|Hailing a taxi|Haggling|Window shopping|" +
      "Proposing|Kissing|Hugging|High five|Shaking hands|Arm wrestling|Tug of war|Pillow fight|Playing hide and seek|" +
      "Blowing out candles|Opening presents|Decorating a Christmas tree|Carol singing|Trick or treating|" +
      "Toasting marshmallows|Pitching a tent|Building a sandcastle|Skimming stones|Flying a kite|Feeding the ducks|" +
      "Walking the dog|Stroking a cat|Milking a cow|Shearing a sheep|Riding a horse|Mucking out|Herding sheep",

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
      "Solar eclipse|Full moon|Shooting star|Milky Way|Comet|Black hole|Tadpole|Caterpillar|Chrysalis|Beehive",

    world: "Big Ben|Tower Bridge|Buckingham Palace|Stonehenge|Loch Ness|Giant's Causeway|Snowdon|Ben Nevis|Lake District|" +
      "Cotswolds|Blackpool Tower|Brighton Pier|White Cliffs of Dover|Hadrian's Wall|Edinburgh Castle|Windsor Castle|" +
      "Tower of London|Westminster Abbey|St Paul's Cathedral|London Eye|Piccadilly Circus|Trafalgar Square|Hyde Park|" +
      "Wembley Stadium|Wimbledon|Glastonbury|Notting Hill Carnival|Edinburgh Festival|Bonfire Night|Remembrance Sunday|" +
      "Pancake Day|Boxing Day|Burns Night|Trooping the Colour|The Grand National|Henley Regatta|Cheese rolling|" +
      "Eisteddfod|Eiffel Tower|Louvre|Colosseum|Leaning Tower of Pisa|Sagrada Familia|Acropolis|Brandenburg Gate|" +
      "Dutch windmill|Matterhorn|Mont Blanc|Venice canals|Gondola|Vatican|Taj Mahal|Great Wall of China|Forbidden City|" +
      "Mount Fuji|Sydney Opera House|Uluru|Great Barrier Reef|Niagara Falls|Grand Canyon|Statue of Liberty|" +
      "Empire State Building|Times Square|Hollywood sign|Golden Gate Bridge|Disneyland|Mount Rushmore|Machu Picchu|" +
      "Christ the Redeemer|Amazon River|Galapagos Islands|Easter Island|Pyramids of Giza|Sphinx|Victoria Falls|" +
      "Table Mountain|Serengeti|Sahara Desert|Mount Everest|Antarctica|North Pole|Bermuda Triangle|Atlantis|Silk Road|" +
      "Panama Canal|Suez Canal|Channel Tunnel|Orient Express|Titanic|Mayflower|Magna Carta|Roman baths|Viking longship|" +
      "Medieval castle|Gunpowder Plot|Great Fire of London|Battle of Hastings|Industrial Revolution|Gold rush|Wild West|" +
      "Olympics|World Cup|Eurovision|Oscars|Christmas market|Carnival in Rio|Oktoberfest|Chinese New Year|Diwali|" +
      "Hogmanay|Thanksgiving|Halloween|Mardi Gras|La Tomatina|Running of the bulls|Iceland|New Zealand|Brazil|Egypt|" +
      "Japan|Canada|Switzerland|Morocco|Mexico|Australia|India|Kenya|Greenland|Scotland|Wales|Ireland|Cornwall|" +
      "Yorkshire Dales|Isle of Wight|Lands End|Fish market|Eden Project|Angel of the North|Crufts|Cowes Week",

    random: "Traffic jam|Bank holiday|Cup of tea|Fish and chips|Sunday roast|Full English breakfast|Chip shop|Pub quiz|" +
      "Karaoke night|Stag do|Hen party|Wedding speech|Job interview|Driving test|School reunion|Christmas jumper|" +
      "Boxing Day sales|Black Friday|Jumble sale|Car boot sale|Village fete|Garden party|Street party|Tea dance|Bingo|" +
      "Fish finger sandwich|Bacon sandwich|Toad in the hole|Yorkshire pudding|Cornish pasty|Scotch egg|Pork pie|" +
      "Crumpet|Marmite|Bubble and squeak|Black pudding|Jaffa Cake|Hobnob|Custard cream|Digestive biscuit|" +
      "Victoria sponge|Sticky toffee pudding|Trifle|Spotted dick|Mushy peas|Ploughman's lunch|Shepherd's pie|" +
      "Cheese on toast|Beans on toast|Mince pie|Christmas pudding|Brussels sprouts|Roast potato|Gravy|Pickled onion|" +
      "Salt and vinegar|Deja vu|Daylight saving|Jet lag|Writer's block|Stage fright|Peer pressure|Midlife crisis|" +
      "Wishful thinking|Spring cleaning|New Year's resolution|Rush hour|Lost property|Fingers crossed|Red tape|" +
      "Cold feet|Elephant in the room|Piece of cake|Butterflies in the stomach|Raining cats and dogs|Spilling the beans|" +
      "Break a leg|Under the weather|Back to square one|Barking up the wrong tree|Let the cat out of the bag|" +
      "Once in a blue moon|Bite the bullet|Cost an arm and a leg|Hit the hay|Sleeping like a log|Chip on your shoulder|" +
      "Bee's knees|Cat's pyjamas|Gobsmacked|Flabbergasted|Hullabaloo|Kerfuffle|Shenanigans|Bamboozled|" +
      "Discombobulated|Pandemonium|Rigmarole|Skedaddle|Whatchamacallit|Thingamajig|Hocus pocus|Abracadabra|" +
      "Rock paper scissors|Hide and seek|Musical chairs|Pass the parcel|Pin the tail on the donkey|Simon says|" +
      "Eye spy|Monopoly|Cluedo|Scrabble|Jenga|Twister|Pictionary|Charades|Dominoes|Snakes and ladders|Tiddlywinks|" +
      "Conkers|Tug of love|Sibling rivalry|Beginner's luck|Fancy dress|Surprise party|Lucky dip|Raffle|Tombola|" +
      "Treasure hunt|Egg and spoon race|Three-legged race|Sack race|Sports day|Nativity play|School disco|Bake sale"
  },

  kids: {
    object: "Teddy bear|Ball|Spoon|Cup|Plate|Chair|Table|Bed|Door|Window|Clock|Phone|Television|Book|Pencil|Crayon|" +
      "Scissors|Glue|Paintbrush|Backpack|Shoes|Socks|Hat|Coat|Gloves|Scarf|Umbrella|Toothbrush|Soap|Towel|Bath|" +
      "Toilet|Mirror|Brush|Comb|Balloon|Kite|Doll|Lego brick|Jigsaw|Drum|Whistle|Trumpet|Torch|Key|Lamp|Candle|Fork|" +
      "Knife|Bucket|Spade|Swing|Slide|Bike|Scooter|Train|Bus|Car|Lorry|Aeroplane|Helicopter|Rocket|Boat|Ship|Digger|" +
      "Tractor|Fire engine|Police car|Ambulance|Wheelbarrow|Ladder|Hammer|Pillow|Blanket|Slippers|Pyjamas|" +
      "Birthday cake|Present|Party hat|Crown|Magic wand|Treasure chest|Telescope|Camera|Computer|Football|Tent|" +
      "Piggy bank|Bubble wand|Rubber duck|Football boots|Raincoat|Wellies|Lunchbox|Pencil case|Sandwich box",

    person: "Teacher|Doctor|Nurse|Dentist|Firefighter|Police officer|Postman|Farmer|Chef|Baker|Builder|Pilot|" +
      "Astronaut|Pirate|Princess|Prince|King|Queen|Knight|Fairy|Witch|Wizard|Giant|Clown|Superhero|Robot|Ghost|" +
      "Mummy|Dad|Grandma|Grandad|Baby|Santa Claus|Elf|Snowman|Cinderella|Snow White|Peter Pan|Peppa Pig|George Pig|" +
      "Bluey|Paddington|Spider-Man|Batman|Superman|Elsa|Anna|Woody|Buzz Lightyear|Shrek|SpongeBob|Winnie the Pooh|" +
      "Tigger|Wallace|Gruffalo|Mr Tumble|Bob the Builder|Fireman Sam|Postman Pat|Thomas the Tank Engine|" +
      "Harry Potter|Robin Hood|Goldilocks|Little Red Riding Hood|Humpty Dumpty|Little Bo Peep|Dragon|Mermaid|" +
      "Cowboy|Scarecrow|Bus driver|Lollipop lady|Vet|Zookeeper|Magician|Dancer|Footballer|Swimmer|Painter|Singer|" +
      "Hairdresser|Window cleaner|Lifeguard|Referee",

    action: "Jumping|Hopping|Skipping|Running|Walking|Crawling|Dancing|Singing|Clapping|Waving|Sleeping|Yawning|" +
      "Sneezing|Laughing|Crying|Smiling|Eating|Drinking|Brushing teeth|Washing hands|Having a bath|Getting dressed|" +
      "Putting on shoes|Reading a book|Drawing|Painting|Colouring in|Cutting with scissors|Building a tower|" +
      "Kicking a ball|Throwing a ball|Catching a ball|Riding a bike|Swimming|Splashing|Paddling|Digging|Climbing|" +
      "Sliding|Swinging|Blowing bubbles|Blowing up a balloon|Flying a kite|Playing hide and seek|Playing the drums|" +
      "Playing the piano|Cooking|Baking a cake|Stirring|Pouring|Planting a seed|Watering flowers|Feeding a baby|" +
      "Walking the dog|Stroking a cat|Waking up|Brushing hair|Tying shoes|Opening a present|Blowing out candles|" +
      "Making a snowman|Throwing snowballs|Building a sandcastle|Eating ice cream|Peeling a banana|Licking a lolly|" +
      "Whispering|Shouting|Tiptoeing|Stomping|Marching|Spinning|Rolling|Falling over|Hugging|Pointing|Winking|" +
      "Nodding|Shaking your head|Flapping like a bird|Roaring like a lion|Hiccuping|Snoring|Tickling|Giggling|" +
      "Counting|Whistling|Slithering like a snake",

    nature: "Dog|Cat|Rabbit|Hamster|Goldfish|Horse|Cow|Pig|Sheep|Chicken|Duck|Goose|Turkey|Donkey|Goat|Frog|Snail|" +
      "Worm|Spider|Bee|Butterfly|Ladybird|Ant|Caterpillar|Fish|Shark|Whale|Dolphin|Octopus|Crab|Turtle|Penguin|Owl|" +
      "Parrot|Robin|Eagle|Lion|Tiger|Elephant|Giraffe|Monkey|Zebra|Hippo|Crocodile|Snake|Kangaroo|Panda|Polar bear|" +
      "Bear|Fox|Squirrel|Hedgehog|Mouse|Bat|Dinosaur|Tree|Flower|Grass|Leaf|Apple tree|Sunflower|Mushroom|Rain|Snow|" +
      "Wind|Sun|Moon|Star|Cloud|Rainbow|Thunder|Lightning|Puddle|Mud|River|Sea|Beach|Mountain|Hill|Island|" +
      "Waterfall|Volcano|Cave|Forest|Garden|Pond|Nest|Egg|Seed",

    world: "Zoo|Farm|Park|Playground|School|Library|Hospital|Supermarket|Cinema|Swimming pool|Seaside|Funfair|Circus|" +
      "Castle|Palace|Lighthouse|Bridge|Tunnel|Airport|Train station|Bus stop|Fire station|Police station|Post office|" +
      "Bakery|Museum|London|Big Ben|Eiffel Tower|Pyramids|Great Wall of China|North Pole|South Pole|Outer space|" +
      "Planet Earth|Mars|Jungle|Desert|Ocean|Antarctica|Africa|Australia|America|England|Scotland|Wales|Ireland|" +
      "France|Spain|Italy|Egypt|China|Japan|Disneyland|Christmas|Easter|Halloween|Bonfire Night|Birthday party|" +
      "Fireworks|Pancake Day|Holiday|Camping|Picnic|Treehouse|Igloo|Windmill|Pirate ship|Space rocket|Santa's grotto|" +
      "Toy shop|Sweet shop|Fish and chip shop|Ice cream van|Swimming lesson",

    random: "Pizza|Chips|Ice cream|Chocolate|Sweets|Biscuit|Cake|Sandwich|Spaghetti|Pancakes|Fish fingers|Sausage|" +
      "Banana|Apple|Orange|Strawberry|Grapes|Carrot|Broccoli|Potato|Cheese|Milk|Toast|Cereal|Popcorn|Lollipop|Jelly|" +
      "Custard|Hide and seek|Tag|Musical statues|Simon says|Pass the parcel|Bedtime|Bath time|Story time|Playtime|" +
      "Birthday|Surprise|Secret|Magic trick|Joke|Dream|Nightmare|Hiccups|Tickle|Giggle|Bubble|Shadow|Echo|Mess|" +
      "Noise|Quiet|Fast|Slow|Hot|Cold|Big|Small|Tall|Short|Happy|Sad|Angry|Scared|Sleepy|Hungry|Thirsty|Dizzy|" +
      "Sunny day|Rainy day|Snowy day|Windy day|Sleepover|Teddy bears picnic|Tooth fairy|Wish|Lucky dip|Bubble bath|" +
      "Fancy dress|Magic carpet"
  }
};

if (typeof module !== "undefined" && module.exports) module.exports = WORDS_RAW;
