/* Catalog of makes and models sold in Poland (Otomoto-style names) and portal URL slugs.
   Used for the Make/Model dropdowns and for the scan's brand pages. UMD. */
(function (root) {
  "use strict";
  // make: [slug, [models]]
  const CATALOG = {
    "Abarth": ["abarth", ["500", "595", "695", "124 Spider", "Punto", "600e"]],
    "Alfa Romeo": ["alfa-romeo", ["147", "156", "159", "166", "Brera", "Giulia", "Giulietta", "GT", "MiTo", "Stelvio", "Tonale", "Junior", "Spider"]],
    "Audi": ["audi", ["A1", "A2", "A3", "A4", "A4 Allroad", "A5", "A6", "A6 Allroad", "A7", "A8", "Q2", "Q3", "Q3 Sportback", "Q4 e-tron", "Q5", "Q5 Sportback", "Q6 e-tron", "Q7", "Q8", "Q8 e-tron", "e-tron", "e-tron GT", "TT", "R8", "S3", "S4", "S5", "S6", "S8", "SQ5", "SQ7", "SQ8", "RS3", "RS4", "RS5", "RS6", "RS7", "RS Q3", "RS Q8", "80", "100"]],
    "BMW": ["bmw", ["Seria 1", "Seria 2", "Seria 3", "Seria 4", "Seria 5", "Seria 6", "Seria 7", "Seria 8", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "XM", "Z3", "Z4", "i3", "i4", "i5", "i7", "i8", "iX", "iX1", "iX2", "iX3", "M2", "M3", "M4", "M5", "M8", "X3 M", "X5 M", "X6 M", "1M"]],
    "BYD": ["byd", ["Atto 2", "Atto 3", "Dolphin", "Dolphin Surf", "Han", "Seal", "Seal U", "Seal 6", "Sealion 7", "Tang"]],
    "Chevrolet": ["chevrolet", ["Aveo", "Camaro", "Captiva", "Corvette", "Cruze", "Lacetti", "Malibu", "Orlando", "Spark", "Trax", "Silverado", "Tahoe"]],
    "Chrysler": ["chrysler", ["300C", "Grand Voyager", "Pacifica", "PT Cruiser", "Sebring", "Voyager"]],
    "Citroën": ["citroen", ["Berlingo", "C1", "C2", "C3", "C3 Aircross", "C3 Picasso", "C4", "C4 Cactus", "C4 Grand Picasso", "C4 Picasso", "C4 SpaceTourer", "C4 X", "C5", "C5 Aircross", "C5 X", "C6", "C8", "C-Crosser", "C-Elysée", "DS3", "DS4", "DS5", "Jumpy", "Nemo", "Saxo", "SpaceTourer", "Xsara", "Xsara Picasso", "ë-C4", "ë-C3"]],
    "Cupra": ["cupra", ["Born", "Formentor", "Leon", "Ateca", "Tavascan", "Terramar"]],
    "Dacia": ["dacia", ["Bigster", "Dokker", "Duster", "Jogger", "Lodgy", "Logan", "Sandero", "Sandero Stepway", "Spring"]],
    "Daewoo": ["daewoo", ["Lanos", "Matiz", "Nubira", "Tico", "Espero", "Leganza"]],
    "Dodge": ["dodge", ["Challenger", "Charger", "Durango", "Journey", "Caliber", "Grand Caravan", "Nitro", "RAM"]],
    "DS Automobiles": ["ds-automobiles", ["DS 3", "DS 3 Crossback", "DS 4", "DS 5", "DS 7", "DS 7 Crossback", "DS 9"]],
    "Fiat": ["fiat", ["124 Spider", "500", "500L", "500X", "500e", "600", "Bravo", "Doblo", "Ducato", "Freemont", "Fullback", "Grande Punto", "Idea", "Linea", "Multipla", "Panda", "Punto", "Punto Evo", "Qubo", "Sedici", "Seicento", "Stilo", "Tipo", "Talento", "Scudo", "Uno", "Cinquecento", "126"]],
    "Ford": ["ford", ["B-MAX", "Bronco", "C-MAX", "EcoSport", "Edge", "Explorer", "Fiesta", "Focus", "Focus C-Max", "Fusion", "Galaxy", "Grand C-MAX", "Ka", "Ka+", "Kuga", "Mondeo", "Mustang", "Mustang Mach-E", "Puma", "Ranger", "S-Max", "Tourneo Connect", "Tourneo Courier", "Tourneo Custom", "Transit", "Transit Custom", "Transit Connect", "Capri", "Escort"]],
    "Honda": ["honda", ["Accord", "City", "Civic", "CR-V", "CR-Z", "e", "e:Ny1", "FR-V", "HR-V", "Insight", "Jazz", "Legend", "S2000", "ZR-V"]],
    "Hyundai": ["hyundai", ["Bayon", "Elantra", "Genesis", "Getz", "i10", "i20", "i30", "i30 N", "i40", "ix20", "ix35", "ix55", "Ioniq", "Ioniq 5", "Ioniq 6", "Kona", "Matrix", "Santa Fe", "Sonata", "Tucson", "Inster", "Accent", "Coupe", "Veloster", "H-1"]],
    "Infiniti": ["infiniti", ["EX", "FX", "G", "Q30", "Q50", "Q60", "Q70", "QX30", "QX50", "QX70"]],
    "Jaguar": ["jaguar", ["E-Pace", "F-Pace", "F-Type", "I-Pace", "S-Type", "X-Type", "XE", "XF", "XJ", "XK"]],
    "Jeep": ["jeep", ["Avenger", "Cherokee", "Commander", "Compass", "Grand Cherokee", "Patriot", "Renegade", "Wrangler", "Gladiator"]],
    "Kia": ["kia", ["Carens", "Carnival", "Ceed", "Cerato", "EV3", "EV6", "EV9", "Niro", "Optima", "Picanto", "ProCeed", "Rio", "Sorento", "Soul", "Sportage", "Stinger", "Stonic", "Venga", "XCeed", "Magentis"]],
    "Lada": ["lada", ["Niva", "Vesta", "Granta", "Kalina", "Priora", "Samara"]],
    "Land Rover": ["land-rover", ["Defender", "Discovery", "Discovery Sport", "Freelander", "Range Rover", "Range Rover Evoque", "Range Rover Sport", "Range Rover Velar"]],
    "Lexus": ["lexus", ["CT", "ES", "GS", "IS", "LBX", "LC", "LS", "LM", "NX", "RC", "RX", "RZ", "UX"]],
    "Maserati": ["maserati", ["Ghibli", "GranTurismo", "Grecale", "Levante", "MC20", "Quattroporte"]],
    "Mazda": ["mazda", ["2", "3", "5", "6", "323", "626", "CX-3", "CX-30", "CX-5", "CX-60", "CX-7", "CX-80", "CX-9", "MX-30", "MX-5", "RX-8", "Premacy", "Tribute"]],
    "Mercedes-Benz": ["mercedes-benz", ["Klasa A", "Klasa B", "Klasa C", "Klasa E", "Klasa G", "Klasa S", "Klasa V", "Klasa X", "Klasa T", "Klasa R", "Klasa M", "Klasa ML", "CL", "CLA", "CLK", "CLS", "EQA", "EQB", "EQC", "EQE", "EQE SUV", "EQS", "EQS SUV", "EQV", "GL", "GLA", "GLB", "GLC", "GLC Coupe", "GLE", "GLE Coupe", "GLK", "GLS", "SL", "SLC", "SLK", "AMG GT", "Citan", "Sprinter", "Vaneo", "Viano", "Vito", "W123", "W124"]],
    "MG": ["mg", ["3", "4", "5", "Cyberster", "EHS", "HS", "Marvel R", "MG4", "MG5", "ZS"]],
    "Mini": ["mini", ["Cooper", "Cooper S", "Clubman", "Countryman", "Paceman", "One", "John Cooper Works", "Aceman", "Coupe", "Roadster", "Cabrio"]],
    "Mitsubishi": ["mitsubishi", ["ASX", "Colt", "Eclipse Cross", "Galant", "Grandis", "L200", "Lancer", "Lancer Evolution", "Outlander", "Pajero", "Pajero Sport", "Space Star"]],
    "Nissan": ["nissan", ["350Z", "370Z", "Ariya", "Almera", "Juke", "Leaf", "Micra", "Murano", "Navara", "Note", "Pathfinder", "Patrol", "Primera", "Pulsar", "Qashqai", "Qashqai+2", "X-Trail", "Townstar", "GT-R", "Tiida"]],
    "Opel": ["opel", ["Adam", "Agila", "Ampera", "Antara", "Astra", "Cascada", "Combo", "Corsa", "Crossland", "Crossland X", "Frontera", "Grandland", "Grandland X", "Insignia", "Karl", "Meriva", "Mokka", "Mokka X", "Movano", "Omega", "Signum", "Tigra", "Vectra", "Vivaro", "Zafira", "Zafira Life", "Rocks-e"]],
    "Peugeot": ["peugeot", ["106", "107", "108", "206", "206 plus", "207", "208", "2008", "301", "306", "307", "308", "3008", "4007", "406", "407", "408", "5008", "508", "607", "807", "Bipper", "Boxer", "Expert", "Partner", "Rifter", "Traveller", "RCZ", "e-208", "e-2008"]],
    "Polestar": ["polestar", ["1", "2", "3", "4"]],
    "Porsche": ["porsche", ["718 Boxster", "718 Cayman", "911", "Boxster", "Cayenne", "Cayenne Coupe", "Cayman", "Macan", "Panamera", "Taycan"]],
    "Renault": ["renault", ["Arkana", "Austral", "Captur", "Clio", "Espace", "Fluence", "Grand Scenic", "Kadjar", "Kangoo", "Koleos", "Laguna", "Master", "Megane", "Megane E-Tech", "Modus", "Rafale", "Scenic", "Symbol", "Talisman", "Thalia", "Trafic", "Twingo", "Twizy", "Vel Satis", "Zoe", "R5", "5 E-Tech"]],
    "Rover": ["rover", ["25", "45", "75", "200", "400", "Streetwise"]],
    "Saab": ["saab", ["9-3", "9-5", "900", "9000"]],
    "Seat": ["seat", ["Alhambra", "Altea", "Altea XL", "Arona", "Ateca", "Cordoba", "Exeo", "Ibiza", "Leon", "Mii", "Tarraco", "Toledo"]],
    "Škoda": ["skoda", ["Citigo", "Elroq", "Enyaq", "Fabia", "Felicia", "Kamiq", "Karoq", "Kodiaq", "Octavia", "Rapid", "Roomster", "Scala", "Superb", "Yeti"]],
    "Smart": ["smart", ["Fortwo", "Forfour", "#1", "#3", "Roadster"]],
    "SsangYong": ["ssangyong", ["Korando", "Kyron", "Musso", "Rexton", "Rodius", "Tivoli", "Tivoli Grand", "Torres", "XLV", "Actyon"]],
    "Subaru": ["subaru", ["BRZ", "Crosstrek", "Forester", "Impreza", "Legacy", "Levorg", "Outback", "Solterra", "Tribeca", "WRX", "XV"]],
    "Suzuki": ["suzuki", ["Across", "Alto", "Baleno", "Celerio", "Grand Vitara", "Ignis", "Jimny", "Kizashi", "Liana", "S-Cross", "Splash", "Swace", "Swift", "SX4", "SX4 S-Cross", "Vitara", "Wagon R+", "e Vitara"]],
    "Tesla": ["tesla", ["Model 3", "Model S", "Model X", "Model Y", "Cybertruck"]],
    "Toyota": ["toyota", ["4-Runner", "Auris", "Avensis", "Avensis Verso", "Aygo", "Aygo X", "bZ4X", "C-HR", "Camry", "Celica", "Corolla", "Corolla Cross", "Corolla Verso", "GR86", "GR Yaris", "GT86", "Highlander", "Hilux", "iQ", "Land Cruiser", "Mirai", "Prius", "Prius+", "Proace", "Proace City Verso", "Proace Verso", "RAV4", "Sienna", "Supra", "Urban Cruiser", "Verso", "Verso-S", "Yaris", "Yaris Cross"]],
    "Volkswagen": ["volkswagen", ["Amarok", "Arteon", "Beetle", "Bora", "Caddy", "California", "Caravelle", "CC", "Crafter", "Eos", "Fox", "Golf", "Golf Plus", "Golf Sportsvan", "ID.3", "ID.4", "ID.5", "ID.7", "ID. Buzz", "Jetta", "Lupo", "Multivan", "New Beetle", "Passat", "Passat CC", "Phaeton", "Polo", "Scirocco", "Sharan", "T-Cross", "T-Roc", "Taigo", "Tiguan", "Tiguan Allspace", "Touareg", "Touran", "Transporter", "Up!", "Vento"]],
    "Volvo": ["volvo", ["C30", "C40", "C70", "EX30", "EX40", "EX90", "S40", "S60", "S80", "S90", "V40", "V40 Cross Country", "V50", "V60", "V60 Cross Country", "V70", "V90", "V90 Cross Country", "XC40", "XC60", "XC70", "XC90"]]
  };

  function fold(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }

  /** Same model written differently on different portals: "C Klasa" / "Klasa C", "Seria 3" / "3 Series". */
  function normalizeModel(make, model) {
    if (!model) return model;
    let m = String(model).trim();
    let x;
    if ((x = m.match(/^([A-Z]{1,3})[ -]?klasa$/i))) m = "Klasa " + x[1].toUpperCase();
    else if ((x = m.match(/^klasa[ -]([A-Z]{1,3})$/i))) m = "Klasa " + x[1].toUpperCase();
    else if ((x = m.match(/^(\d)[ -]?(?:series|seria)$/i))) m = "Seria " + x[1];
    const list = CATALOG[make] && CATALOG[make][1];
    if (list) {
      const f = fold(m);
      const hit = list.find((n) => fold(n) === f);
      if (hit) return hit;
    }
    return m;
  }

  const api = { CATALOG, makes: () => Object.keys(CATALOG), models: (make) => (CATALOG[make] ? CATALOG[make][1].slice() : []), slug: (make) => (CATALOG[make] ? CATALOG[make][0] : null), normalizeModel };
  root.CarModels = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
