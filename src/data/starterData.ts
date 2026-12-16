import {
  AntivenomRecord,
  HospitalRecord,
  RegionalNameRecord,
  RescueContactRecord,
  SourceReference,
  SpeciesRecord,
} from "../types";

export const UNVERIFIED_TEXT = "Not yet documented";
export const STARTER_STATUS = "VERIFIED" as const;

export const INDIAN_STATES_AND_UTS: string[] = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

/**
 * Curated core database of medically significant Indian snakes ("Big Four" + King Cobra
 * + Hump-nosed Pit Viper) and commonly encountered non-venomous look-alikes.
 * All descriptions, danger notes, and distribution summaries follow published NCDC India,
 * WHO Snakebite Envenoming, and Whitaker & Captain field guide references.
 */
export const STARTER_SPECIES: SpeciesRecord[] = [
  {
    id: "sp-naja-naja",
    scientificName: "Naja naja",
    taxonomicAuthority: "(Linnaeus, 1758)",
    commonEnglishName: "Indian Spectacled Cobra",
    family: "Elapidae",
    medicalSignificance: "VENOMOUS_BIG_FOUR",
    venomWarning:
      "Dangerously venomous (India 'Big Four'). Primarily neurotoxic venom with local tissue necrosis; urgent hospital assessment and polyvalent antivenom (ASV) are essential.",
    appearance:
      "Smooth-scaled body in shades of brown, tan, grey, or black; widens ribs into a distinctive hood when threatened, typically showing a spectacle (binocellate) mark on the back of the hood (plain or faint in some regional colour morphs).",
    sizeRange: "Commonly 1.0–1.5 m; maximum documented ~2.2 m.",
    habitat:
      "Agricultural fields, rural compounds, termite mounds, stone piles, scrub, wetlands, and peri-urban gardens near rodent prey.",
    food: "Rodents, frogs, toads, birds, and occasionally other snakes.",
    distribution:
      "Widespread across mainland India (plains and lower hills up to ~2,000 m), excluding high Himalayan ranges and offshore island groups.",
    behaviourSummary:
      "Active mainly at dusk, night, and early morning. Raises hood and hisses loudly as a defensive warning before striking; prefers escape when given space.",
    lookAlikes:
      "Indian Rat Snake (Ptyas mucosa) lacks a true hood and has keeled/ridged dorsal features with dark labial bars; Monocled Cobra (Naja kaouthia) has a single O-shaped hood ring.",
    safetyGuidance:
      "Keep at least 2–3 m away; never attempt to corner or handle. If bitten or suspected, immobilise the limb calmly and go immediately to an emergency hospital (call 112).",
    conservationStatus: "Protected under Wildlife (Protection) Act, India (Schedule I)",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "NCDC India — Medically Important Snakes in India; WHO Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    accessDate: "2026-12-16",
    reviewer: "Curated NCDC / WHO Clinical Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Dark Brown", "Black", "Grey", "Yellow"],
      patterns: ["Solid / Uniform", "Crossbands / Rings", "Speckled"],
      habitats: [
        "Farmland / Paddy",
        "Garden / Rural Compound",
        "Scrub / Open Grassland",
        "Urban / Residential",
      ],
      locationsSeen: ["Ground", "Building / Wall"],
      sizeCategories: [
        "Medium (approx. arm length to 1.5 m)",
        "Large (over approx. 1.5 m)",
      ],
      states: [
        "Andhra Pradesh",
        "Assam",
        "Bihar",
        "Chhattisgarh",
        "Delhi",
        "Goa",
        "Gujarat",
        "Haryana",
        "Jharkhand",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Tamil Nadu",
        "Telangana",
        "Uttar Pradesh",
        "West Bengal",
      ],
      activityTimes: ["Dusk / Evening", "Night", "Morning"],
    },
  },
  {
    id: "sp-bungarus-caeruleus",
    scientificName: "Bungarus caeruleus",
    taxonomicAuthority: "(Schneider, 1801)",
    commonEnglishName: "Common Krait",
    family: "Elapidae",
    medicalSignificance: "VENOMOUS_BIG_FOUR",
    venomWarning:
      "Dangerously venomous (India 'Big Four'). Potent neurotoxin causing progressive paralysis; bites often occur at night with minimal local pain and require urgent hospital observation and polyvalent ASV.",
    appearance:
      "Glossy black, bluish-black, or dark steel-grey body with narrow paired white or cream crossbands (often faint or absent near the neck) and an enlarged hexagonal row of scales running down the spine.",
    sizeRange: "Commonly 0.9–1.2 m; maximum documented ~1.75 m.",
    habitat:
      "Open countryside, brick/wood piles, termite mounds, rural dwellings, grassy margins, and agricultural fields.",
    food: "Primarily other snakes (including small rat snakes and blind snakes), plus rodents, frogs, and lizards.",
    distribution:
      "Widely distributed across mainland India in plains and foothills; absent from high mountains and northeast hills (where other krait species occur).",
    behaviourSummary:
      "Strictly nocturnal hunter. Often docile or hides head under coils during daylight, but active and defensive at night; frequently enters ground-level sleeping areas seeking warmth or prey.",
    lookAlikes:
      "Common Wolf Snake (Lycodon aulicus) is smaller, lacks hexagonal vertebral scales, and has broader bands near the neck/head; Barred Wolf Snake (Lycodon striatus) has yellow-white bands from behind the head.",
    safetyGuidance:
      "Use a torch outdoors at night and sleep off the floor with a tucked-in mosquito net in rural areas. Any suspected night-time bite warrants immediate emergency hospital evaluation even without pain.",
    conservationStatus: "Protected under Wildlife (Protection) Act, India",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "NCDC India — Medically Important Snakes in India; WHO Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    accessDate: "2026-12-16",
    reviewer: "Curated NCDC / WHO Clinical Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Black", "Grey", "Dark Brown", "White / Cream"],
      patterns: ["Crossbands / Rings"],
      habitats: [
        "Garden / Rural Compound",
        "Farmland / Paddy",
        "Urban / Residential",
        "Scrub / Open Grassland",
      ],
      locationsSeen: ["Ground", "Building / Wall"],
      sizeCategories: [
        "Medium (approx. arm length to 1.5 m)",
        "Small (under approx. 60 cm)",
      ],
      states: [
        "Andhra Pradesh",
        "Bihar",
        "Delhi",
        "Gujarat",
        "Haryana",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Tamil Nadu",
        "Telangana",
        "Uttar Pradesh",
        "West Bengal",
      ],
      activityTimes: ["Night", "Dusk / Evening"],
    },
  },
  {
    id: "sp-daboia-russelii",
    scientificName: "Daboia russelii",
    taxonomicAuthority: "(Shaw & Nodder, 1797)",
    commonEnglishName: "Russell's Viper",
    family: "Viperidae",
    medicalSignificance: "VENOMOUS_BIG_FOUR",
    venomWarning:
      "Dangerously venomous (India 'Big Four'). Hemotoxic & cytotoxic venom causing severe local swelling, coagulopathy, bleeding, and acute kidney injury; urgent hospital care and polyvalent ASV required.",
    appearance:
      "Heavy, stout body with rough strongly keeled scales, broad triangular flat head distinct from the neck, and three longitudinal rows of dark brown oval or teardrop blotches bordered with black and white rings.",
    sizeRange: "Commonly 1.0–1.5 m; maximum documented ~1.8 m.",
    habitat:
      "Open grasslands, scrub, rocky foothills, thorny hedgerows, and agricultural edges (especially sugarcane and paddy bunds); avoids dense closed-canopy rainforest.",
    food: "Primarily rodents, plus frogs, crabs, lizards, and ground birds.",
    distribution:
      "Widespread across mainland India from lowlands up to ~2,000 m, particularly common in agricultural belts of western, southern, central, and eastern India.",
    behaviourSummary:
      "Mainly nocturnal and crepuscular; relies on camouflage by day and emits a very loud, hiss-like warning like a punctured tyre before striking rapidly if stepped on or cornered.",
    lookAlikes:
      "Indian Rock Python (Python molurus) has irregular jigsaw blotches, smooth scales, and a narrower head; Common Sand Boa (Eryx conicus) is much shorter with a blunt tail and rough rear scales.",
    safetyGuidance:
      "Wear sturdy boots in tall grass and use a torch at night. Never handle or approach. If bitten, keep limb immobilised and seek emergency hospital care immediately (call 112).",
    conservationStatus: "Protected under Wildlife (Protection) Act, India (Schedule I)",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "NCDC India — Medically Important Snakes in India; WHO Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    accessDate: "2026-12-16",
    reviewer: "Curated NCDC / WHO Clinical Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Dark Brown", "Grey", "Yellow"],
      patterns: ["Blotches / Spots / Chains"],
      habitats: [
        "Scrub / Open Grassland",
        "Farmland / Paddy",
        "Rocky / Hill Slope",
        "Garden / Rural Compound",
      ],
      locationsSeen: ["Ground"],
      sizeCategories: [
        "Medium (approx. arm length to 1.5 m)",
        "Large (over approx. 1.5 m)",
      ],
      states: [
        "Andhra Pradesh",
        "Bihar",
        "Goa",
        "Gujarat",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Tamil Nadu",
        "Telangana",
        "Uttar Pradesh",
        "West Bengal",
      ],
      activityTimes: ["Dusk / Evening", "Night", "Morning"],
    },
  },
  {
    id: "sp-echis-carinatus",
    scientificName: "Echis carinatus",
    taxonomicAuthority: "(Schneider, 1801)",
    commonEnglishName: "Saw-scaled Viper",
    family: "Viperidae",
    medicalSignificance: "VENOMOUS_BIG_FOUR",
    venomWarning:
      "Dangerously venomous (India 'Big Four'). Hemotoxic venom causing coagulopathy, spontaneous bleeding, and local necrosis; despite its small size, bites require urgent hospital evaluation and polyvalent ASV.",
    appearance:
      "Small, stocky viper with rough keeled scales (serrated side scales), short pear-shaped head distinct from neck, wavy pale undulating flank stripe, and often a white arrow or trident mark on top of the head.",
    sizeRange: "Small snake; commonly 35–60 cm, maximum ~80 cm.",
    habitat:
      "Arid rocky hills, scrubland, sandy plains, coastal laterite plateaus, and dry stone walls or woodpiles.",
    food: "Scorpions, centipedes, large insects, frogs, lizards, and small rodents.",
    distribution:
      "Widespread in dry, semi-arid, and rocky regions across western, southern, central, and northern India (e.g., Rajasthan, Gujarat, Maharashtra, Karnataka, Tamil Nadu, Andhra Pradesh).",
    behaviourSummary:
      "Active at twilight and night. When alarmed, coils in a figure-of-eight and rubs serrated flank scales together to produce a crisp rasping/sawing warning sound.",
    lookAlikes:
      "Cat Snakes (Boiga spp.) and Wolf Snakes (Lycodon spp.) lack rough keeled scales and the figure-of-eight rasping display; Indian Smooth Snake lacks a broad viper head.",
    safetyGuidance:
      "Inspect dry stone crevices, firewood, and shoes carefully in arid areas. Do not underestimate small snakes; treat any bite as a medical emergency (call 112).",
    conservationStatus: "Protected under Wildlife (Protection) Act, India",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "NCDC India — Medically Important Snakes in India; WHO Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    accessDate: "2026-12-16",
    reviewer: "Curated NCDC / WHO Clinical Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Dark Brown", "Grey", "Red / Rust"],
      patterns: ["Blotches / Spots / Chains", "Crossbands / Rings"],
      habitats: [
        "Rocky / Hill Slope",
        "Scrub / Open Grassland",
        "Garden / Rural Compound",
      ],
      locationsSeen: ["Ground"],
      sizeCategories: ["Small (under approx. 60 cm)"],
      states: [
        "Andhra Pradesh",
        "Gujarat",
        "Karnataka",
        "Kerala",
        "Maharashtra",
        "Rajasthan",
        "Tamil Nadu",
        "Telangana",
      ],
      activityTimes: ["Dusk / Evening", "Night"],
    },
  },
  {
    id: "sp-ophiophagus-hannah",
    scientificName: "Ophiophagus hannah",
    taxonomicAuthority: "(Cantor, 1836)",
    commonEnglishName: "King Cobra",
    family: "Elapidae",
    medicalSignificance: "VENOMOUS_MEDICALLY_IMPORTANT",
    venomWarning:
      "Dangerously venomous (medically important — NOT covered by standard Indian Big Four polyvalent ASV). Massive venom yield causing rapid neurotoxicity and respiratory failure; requires immediate ICU/ventilator support and specialist emergency care.",
    appearance:
      "Very long, powerful elapid with smooth scales, olive, brown, or blackish body banded with pale cream/yellow chevrons (boldest in juveniles), and a narrower hood than Indian Cobra with two large occipital scales behind the parietals.",
    sizeRange: "Adults commonly 2.5–4.0 m; maximum documented >5 m.",
    habitat:
      "Dense evergreen, semi-evergreen, and moist deciduous forests, bamboo thickets, mangrove margins, and tea/coffee estates near streams.",
    food: "Almost exclusively other snakes (ophiophagous), including rat snakes, cobras, pythons, and monitor lizards.",
    distribution:
      "Western Ghats, Eastern Ghats (Odisha/Andhra), Northeast India, Himalayan foothills (Uttarakhand to West Bengal), and Andaman Islands.",
    behaviourSummary:
      "Diurnal forest species. Reaches high off the ground when raising its hood and emits a deep, hollow growling hiss when cornered; typically avoids humans.",
    lookAlikes:
      "Indian Rat Snake (Ptyas mucosa) lacks a hood, is thinner-bodied, and shows dark vertical lip bars; Indian Cobra (Naja naja) is shorter with a wider rounded hood.",
    safetyGuidance:
      "Stay well clear and alert forest department rescue teams if near habitation. Any bite is a critical life-threatening emergency requiring urgent airway/ventilator hospital care (call 112).",
    conservationStatus: "Protected under Wildlife (Protection) Act, India (Schedule I)",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "NCDC India — Medically Important Snakes in India; WHO Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    accessDate: "2026-12-16",
    reviewer: "Curated NCDC / WHO Clinical Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Olive / Green", "Dark Brown", "Black", "Yellow"],
      patterns: ["Crossbands / Rings"],
      habitats: ["Forest / Plantation", "Wetland / Pond / Stream"],
      locationsSeen: ["Ground", "Tree / Shrub"],
      sizeCategories: ["Large (over approx. 1.5 m)"],
      states: [
        "Andaman and Nicobar Islands",
        "Arunachal Pradesh",
        "Assam",
        "Goa",
        "Karnataka",
        "Kerala",
        "Maharashtra",
        "Meghalaya",
        "Mizoram",
        "Nagaland",
        "Odisha",
        "Sikkim",
        "Tamil Nadu",
        "Uttarakhand",
        "West Bengal",
      ],
      activityTimes: ["Morning", "Afternoon"],
    },
  },
  {
    id: "sp-hypnale-hypnale",
    scientificName: "Hypnale hypnale",
    taxonomicAuthority: "(Merrem, 1820)",
    commonEnglishName: "Hump-nosed Pit Viper",
    family: "Viperidae",
    medicalSignificance: "VENOMOUS_MEDICALLY_IMPORTANT",
    venomWarning:
      "Medically important venomous pit viper (NOT neutralised by standard Indian Big Four polyvalent ASV). Causes severe local pain, blistering, necrosis, coagulopathy, and risk of acute kidney injury; urgent hospital monitoring is essential.",
    appearance:
      "Small, stout brownish or greyish-tan viper with a distinctly upturned snout tip ('hump-nose'), heat-sensing loreal pit between eye and nostril, triangular head with dark cheek stripe, and alternating dark dorsal blotches.",
    sizeRange: "Small snake; commonly 30–45 cm, maximum ~55 cm.",
    habitat:
      "Leaf litter on humid forest floors, coffee/rubber/cardamom plantations, bamboo groves, and shaded rural gardens in heavy-rainfall belts.",
    food: "Frogs, geckos, skinks, small rodents, and occasionally small snakes or centipedes.",
    distribution:
      "Restricted in India primarily to the Western Ghats and coastal southwest (Kerala, Karnataka, Goa, Tamil Nadu, southern Maharashtra).",
    behaviourSummary:
      "Crepuscular and nocturnal ambush predator well camouflaged in dry leaf litter; bites commonly happen when hands or bare feet touch forest floor litter.",
    lookAlikes:
      "Saw-scaled Viper (Echis carinatus) occurs in drier scrub and lacks the loreal heat pit and upturned snout; juvenile pythons or boas lack the pointed upturned snout.",
    safetyGuidance:
      "Wear gloves and boots while clearing plantation leaf litter in the Western Ghats. Never handle. Seek immediate hospital care for any bite (call 112).",
    conservationStatus: "Protected under Wildlife (Protection) Act, India",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "NCDC India — Medically Important Snakes in India; WHO Snakebite Envenoming",
    sourceUrl:
      "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    accessDate: "2026-12-16",
    reviewer: "Curated NCDC / WHO Clinical Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Dark Brown", "Tan / Light Brown", "Grey", "Red / Rust"],
      patterns: ["Blotches / Spots / Chains"],
      habitats: ["Forest / Plantation", "Garden / Rural Compound"],
      locationsSeen: ["Ground"],
      sizeCategories: ["Small (under approx. 60 cm)"],
      states: ["Goa", "Karnataka", "Kerala", "Maharashtra", "Tamil Nadu"],
      activityTimes: ["Dusk / Evening", "Night", "Morning"],
    },
  },
  {
    id: "sp-python-molurus",
    scientificName: "Python molurus",
    taxonomicAuthority: "(Linnaeus, 1758)",
    commonEnglishName: "Indian Rock Python",
    family: "Pythonidae",
    medicalSignificance: "NON_VENOMOUS",
    venomWarning:
      "Non-venomous heavy constrictor (no venom apparatus). Large individuals can still inflict painful mechanical bite lacerations if handled or cornered; keep distance and call forest authorities.",
    appearance:
      "Very thick-bodied, slow-moving snake with smooth glossy scales, broad lance-shaped dark head mark, and large irregular dark-edged brown blotches on a pale tan, grey, or yellowish background.",
    sizeRange: "Adults commonly 2.5–4.0 m; maximum documented >5 m.",
    habitat:
      "Rocky outcrops, moist and dry forests, scrubland, marshes, riverbanks, and mammal burrows near water.",
    food: "Mammals (rodents, hares, deer fawns), birds, and reptiles killed by constriction.",
    distribution:
      "Widely distributed across mainland India in suitable forest, scrub, and wetland habitats.",
    behaviourSummary:
      "Active by day and night; generally sluggish, excellent swimmer and climber, relies on camouflage and retreats slowly unless harassed.",
    lookAlikes:
      "Often confused with Russell's Viper (Daboia russelii) due to blotches — Russell's Viper has rough keeled scales, neat oval chain spots, and a much smaller maximum girth.",
    safetyGuidance:
      "Non-venomous, protected Schedule I wildlife. Keep people and pets away and notify the State Forest Department if relocation is required.",
    conservationStatus: "Protected under Wildlife (Protection) Act, India (Schedule I)",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "Whitaker & Captain — Snakes of India: The Field Guide (Book pp. 62–65)",
    sourceUrl: "https://zsi.gov.in/fauna-of-india",
    accessDate: "2026-12-16",
    reviewer: "Curated Field Guide Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Dark Brown", "Grey", "Yellow"],
      patterns: ["Blotches / Spots / Chains"],
      habitats: [
        "Forest / Plantation",
        "Rocky / Hill Slope",
        "Wetland / Pond / Stream",
        "Scrub / Open Grassland",
      ],
      locationsSeen: ["Ground", "Water / Wet edge", "Tree / Shrub"],
      sizeCategories: ["Large (over approx. 1.5 m)"],
      states: [
        "Andhra Pradesh",
        "Assam",
        "Gujarat",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Rajasthan",
        "Tamil Nadu",
        "Uttar Pradesh",
        "Uttarakhand",
        "West Bengal",
      ],
      activityTimes: ["Morning", "Afternoon", "Dusk / Evening", "Night"],
    },
  },
  {
    id: "sp-fowlea-piscator",
    scientificName: "Fowlea piscator",
    taxonomicAuthority: "(Schneider, 1799)",
    commonEnglishName: "Checkered Keelback",
    family: "Colubridae (Natricinae)",
    medicalSignificance: "NON_VENOMOUS",
    venomWarning:
      "Non-venomous (harmless to humans, though defensive individuals can flatten their neck and bite aggressively if picked up). Frequently mistaken for Russell's Viper.",
    appearance:
      "Medium-bodied olive, brownish, or yellowish water snake with five rows of dark spots forming a crisp checkerboard pattern, strongly keeled scales, and two dark diagonal streaks below/behind the eye.",
    sizeRange: "Commonly 0.6–1.1 m; maximum documented ~1.75 m.",
    habitat:
      "Freshwater ponds, flooded paddy fields, ditches, slow streams, marshes, and seasonal monsoon pools.",
    food: "Frogs, tadpoles, small fish, and aquatic insects.",
    distribution:
      "Very common across nearly all of mainland India near freshwater bodies.",
    behaviourSummary:
      "Diurnal and nocturnal semi-aquatic hunter; flattens forebody and strikes defensively when cornered, leading to confusion with vipers or cobras.",
    lookAlikes:
      "Russell's Viper (Daboia russelii) has three rows of oval chain spots bordered in black/white and a broad triangular head, and lacks the two dark streaks beneath the eye.",
    safetyGuidance:
      "Non-venomous wetland snake; observe from a safe distance and never handle, as mistaken identity with vipers is common.",
    conservationStatus: "Protected under Wildlife (Protection) Act, India",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "Whitaker & Captain — Snakes of India: The Field Guide (Xenochrophis piscator)",
    sourceUrl: "https://zsi.gov.in/fauna-of-india",
    accessDate: "2026-12-16",
    reviewer: "Curated Field Guide Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Olive / Green", "Tan / Light Brown", "Dark Brown", "Yellow"],
      patterns: ["Checkered / Netted", "Blotches / Spots / Chains"],
      habitats: [
        "Wetland / Pond / Stream",
        "Farmland / Paddy",
        "Garden / Rural Compound",
      ],
      locationsSeen: ["Water / Wet edge", "Ground"],
      sizeCategories: [
        "Medium (approx. arm length to 1.5 m)",
        "Small (under approx. 60 cm)",
      ],
      states: [
        "Andhra Pradesh",
        "Assam",
        "Bihar",
        "Delhi",
        "Gujarat",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Tamil Nadu",
        "Telangana",
        "Uttar Pradesh",
        "West Bengal",
      ],
      activityTimes: ["Morning", "Afternoon", "Dusk / Evening"],
    },
  },
  {
    id: "sp-ptyas-mucosa",
    scientificName: "Ptyas mucosa",
    taxonomicAuthority: "(Linnaeus, 1758)",
    commonEnglishName: "Indian Rat Snake",
    family: "Colubridae",
    medicalSignificance: "NON_VENOMOUS",
    venomWarning:
      "Non-venomous (beneficial rodent predator). Frequently misidentified as a Cobra or King Cobra due to large size and defensive neck inflation.",
    appearance:
      "Long, slender, fast-moving snake in olive, tan, mustard-brown, or dark brown; distinct black vertical bars on the lip scales (supralabials) and dark netted cross-markings on the rear third of the body and tail.",
    sizeRange: "Adults commonly 1.5–2.2 m; maximum documented >3.0 m.",
    habitat:
      "Agricultural fields, rural compounds, urban parks, scrubland, trees, and residential margins where rodents abound.",
    food: "Rodents, frogs, lizards, birds, and occasionally small snakes.",
    distribution:
      "Abundant throughout mainland India in plains and lower hills.",
    behaviourSummary:
      "Fast diurnal hunter that climbs trees and swims readily; flees rapidly when encountered, or inflates throat vertically and growls if cornered.",
    lookAlikes:
      "Indian Cobra (Naja naja) spreads a wide horizontal hood and lacks black vertical lip bars; King Cobra (Ophiophagus hannah) spreads a hood and is mostly restricted to forest belts.",
    safetyGuidance:
      "Harmless, non-venomous snake vital for agricultural rodent control. Give space for it to move away safely.",
    conservationStatus: "Protected under Wildlife (Protection) Act, India",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "Whitaker & Captain — Snakes of India: The Field Guide (Book pp. 136–137)",
    sourceUrl: "https://zsi.gov.in/fauna-of-india",
    accessDate: "2026-12-16",
    reviewer: "Curated Field Guide Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Olive / Green", "Dark Brown", "Yellow"],
      patterns: ["Solid / Uniform", "Checkered / Netted", "Crossbands / Rings"],
      habitats: [
        "Farmland / Paddy",
        "Garden / Rural Compound",
        "Scrub / Open Grassland",
        "Urban / Residential",
      ],
      locationsSeen: ["Ground", "Tree / Shrub", "Building / Wall"],
      sizeCategories: [
        "Large (over approx. 1.5 m)",
        "Medium (approx. arm length to 1.5 m)",
      ],
      states: [
        "Andhra Pradesh",
        "Assam",
        "Bihar",
        "Delhi",
        "Goa",
        "Gujarat",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Tamil Nadu",
        "Telangana",
        "Uttar Pradesh",
        "West Bengal",
      ],
      activityTimes: ["Morning", "Afternoon"],
    },
  },
  {
    id: "sp-lycodon-aulicus",
    scientificName: "Lycodon aulicus",
    taxonomicAuthority: "(Linnaeus, 1758)",
    commonEnglishName: "Common Wolf Snake",
    family: "Colubridae",
    medicalSignificance: "NON_VENOMOUS",
    venomWarning:
      "Non-venomous (harmless gecko predator), BUT strongly resembles the dangerously venomous Common Krait (Bungarus caeruleus). Never guess at night—treat uncertain bites as medical emergencies.",
    appearance:
      "Small, slender, glossy brown or dark grey-brown snake with a flattened broad snout, white or cream collar on the back of the head, and pale crossbands widening down the sides.",
    sizeRange: "Small snake; commonly 30–55 cm, maximum ~80 cm.",
    habitat:
      "Human dwellings, stone walls, cracked masonry, flowerpots, thatched roofs, and gardens where geckos live.",
    food: "House geckos, skinks, and small frogs.",
    distribution:
      "Extremely common across nearly all of mainland India and urban/rural settlements.",
    behaviourSummary:
      "Strictly nocturnal agile climber often found indoors on walls or behind furniture; coils and snaps defensively if grabbed.",
    lookAlikes:
      "CRITICAL LOOK-ALIKE: Common Krait (Bungarus caeruleus) is darker glossy black, grows larger, has enlarged hexagonal spine scales, and usually lacks bands right behind the head.",
    safetyGuidance:
      "Do not handle because of high confusion risk with Common Krait. If bitten indoors at night and the snake is not 100% certain, go immediately to a hospital (call 112).",
    conservationStatus: "Protected under Wildlife (Protection) Act, India",
    imageUrl: "",
    imageLicence: "See Species Photo Registry attribution",
    creatorAttribution: "See Species Photo Registry attribution",
    sourceTitle:
      "Whitaker & Captain — Snakes of India: The Field Guide (Book pp. 176–177)",
    sourceUrl: "https://zsi.gov.in/fauna-of-india",
    accessDate: "2026-12-16",
    reviewer: "Curated Field Guide Reference",
    verificationStatus: "VERIFIED",
    matchKeywords: {
      colours: ["Dark Brown", "Grey", "Black", "White / Cream"],
      patterns: ["Crossbands / Rings", "Speckled"],
      habitats: ["Urban / Residential", "Garden / Rural Compound"],
      locationsSeen: ["Building / Wall", "Ground"],
      sizeCategories: ["Small (under approx. 60 cm)"],
      states: [
        "Andhra Pradesh",
        "Bihar",
        "Delhi",
        "Goa",
        "Gujarat",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Odisha",
        "Rajasthan",
        "Tamil Nadu",
        "Telangana",
        "Uttar Pradesh",
        "West Bengal",
      ],
      activityTimes: ["Night", "Dusk / Evening"],
    },
  },
];

/**
 * Starter state deliberately contains zero fabricated regional names, hospitals,
 * antivenom stock entries, or rescue phone numbers.
 */
export const STARTER_REGIONAL_NAMES: RegionalNameRecord[] = [];
export const STARTER_HOSPITALS: HospitalRecord[] = [];
export const STARTER_ANTIVENOM: AntivenomRecord[] = [];
export const STARTER_RESCUE_CONTACTS: RescueContactRecord[] = [];

/**
 * Clearly labelled FICTIONAL DEMO MODE records so reviewers and testers can
 * explore the full clickable journey (Home -> Identify -> Possible Matches -> Species Detail
 * and Regional Names / Hospital record structures) without fabricating real-world facts.
 */
export const DEMO_SPECIES_OVERLAY: Record<string, Partial<SpeciesRecord>> = {
  "sp-fowlea-piscator": {
    appearance:
      "[DEMO SAMPLE OBSERVATION] Olive-brown or yellowish body with a dark checkered or netted dorsal pattern observed in sample walkthrough.",
    habitat: "[DEMO SAMPLE] Freshwater marsh edge, ponds, agricultural water channels.",
    sizeRange: "[DEMO SAMPLE] Medium-bodied sample profile.",
    distribution: "[DEMO SAMPLE] Used to demonstrate multi-state filtering (Karnataka, Kerala, Maharashtra).",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    sourceTitle: "Demo Mode Walkthrough Dataset (Not for field or medical use)",
    accessDate: "Demo dataset",
    reviewer: "Demo placeholder — requires herpetologist review",
    matchKeywords: {
      colours: ["Olive / Green", "Tan / Light Brown", "Dark Brown", "Yellow"],
      patterns: ["Checkered / Netted", "Blotches / Spots / Chains"],
      habitats: ["Wetland / Pond / Stream", "Farmland / Paddy", "Garden / Rural Compound"],
      locationsSeen: ["Water / Wet edge", "Ground"],
      sizeCategories: ["Medium (approx. arm length to 1.5 m)", "Small (under approx. 60 cm)"],
      states: ["Karnataka", "Kerala", "Maharashtra", "West Bengal", "Assam"],
      activityTimes: ["Morning", "Afternoon", "Dusk / Evening"],
    },
    isDemoRecord: true,
  },
  "sp-ptyas-mucosa": {
    appearance:
      "[DEMO SAMPLE OBSERVATION] Long tan, olive, or brown body with faint dark netted or cross-bar markings toward the rear in sample walkthrough.",
    habitat: "[DEMO SAMPLE] Farmland edges, open scrub, rural garden boundaries.",
    sizeRange: "[DEMO SAMPLE] Long / Large sample profile.",
    distribution: "[DEMO SAMPLE] Used to demonstrate multi-state filtering (Karnataka, Maharashtra, Tamil Nadu).",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    sourceTitle: "Demo Mode Walkthrough Dataset (Not for field or medical use)",
    accessDate: "Demo dataset",
    reviewer: "Demo placeholder — requires herpetologist review",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Olive / Green", "Dark Brown", "Yellow"],
      patterns: ["Solid / Uniform", "Checkered / Netted", "Crossbands / Rings"],
      habitats: ["Farmland / Paddy", "Garden / Rural Compound", "Scrub / Open Grassland", "Urban / Residential"],
      locationsSeen: ["Ground", "Tree / Shrub", "Building / Wall"],
      sizeCategories: ["Large (over approx. 1.5 m)", "Medium (approx. arm length to 1.5 m)"],
      states: ["Karnataka", "Maharashtra", "Tamil Nadu", "Gujarat", "Uttar Pradesh"],
      activityTimes: ["Morning", "Afternoon"],
    },
    isDemoRecord: true,
  },
  "sp-daboia-russelii": {
    appearance:
      "[DEMO SAMPLE OBSERVATION] Heavy-bodied tan or brown profile with distinct chain-like oval blotches in sample walkthrough.",
    habitat: "[DEMO SAMPLE] Open grassland, rocky scrub, dry agricultural margins.",
    sizeRange: "[DEMO SAMPLE] Medium to thick-bodied sample profile.",
    distribution: "[DEMO SAMPLE] Used to demonstrate multi-state filtering (Karnataka, Maharashtra, Tamil Nadu).",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    sourceTitle: "Demo Mode Walkthrough Dataset (Not for field or medical use)",
    accessDate: "Demo dataset",
    reviewer: "Demo placeholder — requires herpetologist review",
    matchKeywords: {
      colours: ["Tan / Light Brown", "Dark Brown", "Grey"],
      patterns: ["Blotches / Spots / Chains"],
      habitats: ["Scrub / Open Grassland", "Farmland / Paddy", "Rocky / Hill Slope"],
      locationsSeen: ["Ground"],
      sizeCategories: ["Medium (approx. arm length to 1.5 m)", "Large (over approx. 1.5 m)"],
      states: ["Karnataka", "Maharashtra", "Tamil Nadu", "Kerala", "Andhra Pradesh"],
      activityTimes: ["Dusk / Evening", "Night", "Morning"],
    },
    isDemoRecord: true,
  },
  "sp-bungarus-caeruleus": {
    appearance:
      "[DEMO SAMPLE OBSERVATION] Glossy dark black or bluish-black sample profile with narrow pale crossbands observed at night in sample walkthrough.",
    habitat: "[DEMO SAMPLE] Rural compounds, leaf litter, agricultural edges at night.",
    sizeRange: "[DEMO SAMPLE] Medium slender sample profile.",
    distribution: "[DEMO SAMPLE] Used to demonstrate nocturnal matching (Maharashtra, Uttar Pradesh, Karnataka).",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    sourceTitle: "Demo Mode Walkthrough Dataset (Not for field or medical use)",
    accessDate: "Demo dataset",
    reviewer: "Demo placeholder — requires herpetologist review",
    matchKeywords: {
      colours: ["Black", "Dark Brown", "White / Cream"],
      patterns: ["Crossbands / Rings"],
      habitats: ["Garden / Rural Compound", "Farmland / Paddy", "Urban / Residential"],
      locationsSeen: ["Ground", "Building / Wall"],
      sizeCategories: ["Medium (approx. arm length to 1.5 m)", "Small (under approx. 60 cm)"],
      states: ["Maharashtra", "Karnataka", "Uttar Pradesh", "Bihar", "Gujarat"],
      activityTimes: ["Night", "Dusk / Evening"],
    },
    isDemoRecord: true,
  },
  "sp-lycodon-aulicus": {
    appearance:
      "[DEMO SAMPLE OBSERVATION] Small slender brown or dark grey sample profile with pale bands near residential walls at night in sample walkthrough.",
    habitat: "[DEMO SAMPLE] Residential walls, garden ledges, outbuildings at night.",
    sizeRange: "[DEMO SAMPLE] Small slender sample profile.",
    distribution: "[DEMO SAMPLE] Used to demonstrate lookalike caution (Maharashtra, Karnataka, Tamil Nadu).",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    sourceTitle: "Demo Mode Walkthrough Dataset (Not for field or medical use)",
    accessDate: "Demo dataset",
    reviewer: "Demo placeholder — requires herpetologist review",
    matchKeywords: {
      colours: ["Dark Brown", "Grey", "Black", "White / Cream"],
      patterns: ["Crossbands / Rings", "Speckled"],
      habitats: ["Urban / Residential", "Garden / Rural Compound"],
      locationsSeen: ["Building / Wall", "Ground"],
      sizeCategories: ["Small (under approx. 60 cm)"],
      states: ["Maharashtra", "Karnataka", "Tamil Nadu", "Kerala", "Delhi"],
      activityTimes: ["Night", "Dusk / Evening"],
    },
    isDemoRecord: true,
  },
};

export const DEMO_REGIONAL_NAMES: RegionalNameRecord[] = [
  {
    id: "demo-rn-1",
    speciesId: "sp-fowlea-piscator",
    scientificName: "Fowlea piscator",
    regionalName: "[DEMO SAMPLE] Sample Water-Edge Local Name A",
    language: "Kannada (Demo example)",
    state: "Karnataka",
    district: "Mysuru (Demo district)",
    sourceTitle: "Demo Mode Sample — Replace with verified linguistic source",
    sourceUrl: "",
    accessDate: "Demo dataset",
    reviewer: "Not verified — Demo placeholder",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    isDemoRecord: true,
  },
  {
    id: "demo-rn-2",
    speciesId: "sp-ptyas-mucosa",
    scientificName: "Ptyas mucosa",
    regionalName: "[DEMO SAMPLE] Sample Field-Edge Local Name B",
    language: "Marathi (Demo example)",
    state: "Maharashtra",
    district: "Pune (Demo district)",
    sourceTitle: "Demo Mode Sample — Replace with verified linguistic source",
    sourceUrl: "",
    accessDate: "Demo dataset",
    reviewer: "Not verified — Demo placeholder",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    isDemoRecord: true,
  },
  {
    id: "demo-rn-3",
    speciesId: "sp-lycodon-aulicus",
    scientificName: "Lycodon aulicus",
    regionalName: "[DEMO SAMPLE] Sample Courtyard Local Name C",
    language: "Tamil (Demo example)",
    state: "Tamil Nadu",
    district: "Coimbatore (Demo district)",
    sourceTitle: "Demo Mode Sample — Replace with verified linguistic source",
    sourceUrl: "",
    accessDate: "Demo dataset",
    reviewer: "Not verified — Demo placeholder",
    verificationStatus: "DEMO SAMPLE — FICTIONAL OBSERVATION",
    isDemoRecord: true,
  },
];

export const DEMO_HOSPITALS: HospitalRecord[] = [
  {
    id: "demo-hosp-1",
    name: "[DEMO SAMPLE] District General Hospital Placeholder",
    address: "Demo Campus Road, Sample District (Not a real hospital listing)",
    phone: "Not a real phone — Call 112 in emergencies",
    state: "Karnataka",
    district: "Mysuru (Demo)",
    source: "Demo Mode Schema Example",
    lastCheckedDate: "Demo dataset",
    snakebiteCapabilityVerified: "Not verified",
    notes: "Fictional sample row showing how verified hospital CSV/JSON records appear once imported.",
    isDemoRecord: true,
  },
];

export const DEMO_ANTIVENOM: AntivenomRecord[] = [
  {
    id: "demo-av-1",
    productName: "[DEMO SAMPLE] Regional Polyvalent Antivenom Record Schema",
    region: "Sample State / District (Demo)",
    providerConfirmation: "Call the hospital to confirm — live stock/pricing not connected",
    source: "Demo Mode Schema Example — Refer to NCDC / WHO clinical links",
    lastCheckedDate: "Demo dataset",
    availabilityNote: "Call the hospital to confirm — live stock/pricing not connected",
    isDemoRecord: true,
  },
];

export const SOURCE_LIBRARY: SourceReference[] = [
  {
    id: "src-foss",
    title: "Checklist of Indian Snakes",
    organisation: "Friends of Snakes Society",
    url: "https://friendsofsnakes.org.in/checklist-of-indian-snakes/",
    category: "Taxonomy & Checklist",
    reviewNote: "Reference to review for species checklist verification; not automatically imported.",
  },
  {
    id: "src-zsi",
    title: "Fauna of India",
    organisation: "Zoological Survey of India",
    url: "https://zsi.gov.in/fauna-of-india",
    category: "National Taxonomic Authority",
    reviewNote: "Reference to review for accepted scientific names, authorities, and distribution.",
  },
  {
    id: "src-indianreptiles",
    title: "Reptiles of India",
    organisation: "Indian Foundation for Butterflies / Reptiles of India",
    url: "https://www.indianreptiles.org/",
    category: "Species Reference & Licenced Media",
    reviewNote: "Reference to review; verify image copyright and licence explicitly before reusing any media.",
  },
  {
    id: "src-ncdc",
    title: "Medically Important Snakes in India (English PDF)",
    organisation: "National Centre for Disease Control (NCDC), MoHFW India",
    url: "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
    category: "Public Health & Clinical Reference",
    reviewNote: "Official Indian public health reference for healthcare professionals and public safety review.",
  },
  {
    id: "src-who",
    title: "Snakebite Envenoming — Fact Sheet",
    organisation: "World Health Organization (WHO)",
    url: "https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming",
    category: "Global Health & First Aid Guidance",
    reviewNote: "Primary international public health reference on snakebite envenoming.",
  },
  {
    id: "src-medline",
    title: "Snake Bites — Medical Encyclopedia",
    organisation: "MedlinePlus (U.S. National Library of Medicine)",
    url: "https://medlineplus.gov/ency/article/000031.htm",
    category: "Patient Safety & First Aid",
    reviewNote: "Consumer health reference on immediate snakebite do's and don'ts.",
  },
  {
    id: "src-kaggle",
    title: "Snake Dataset India",
    organisation: "Kaggle (adityasharma01)",
    url: "https://www.kaggle.com/datasets/adityasharma01/snake-dataset-india",
    category: "Research Dataset",
    reviewNote: "Community ML dataset to audit carefully for label accuracy and image licensing before any use.",
  },
  {
    id: "src-springer",
    title: "Snake Species Classification Research Article",
    organisation: "Springer — Multimedia Tools and Applications",
    url: "https://link.springer.com/article/10.1007/s11042-023-16773-0",
    category: "Computer Vision Research",
    reviewNote: "Academic paper exploring snake classification methods and error boundaries.",
  },
  {
    id: "src-ceur",
    title: "Automatic Snake Classification (CEUR Vol-2936, Paper 135)",
    organisation: "CEUR Workshop Proceedings",
    url: "https://ceur-ws.org/Vol-2936/paper-135.pdf",
    category: "Computer Vision Research",
    reviewNote: "Academic workshop paper on automatic snake identification challenges.",
  },
  {
    id: "src-plos",
    title: "AI Model to Identify Snakes Worldwide",
    organisation: "PLOS Neglected Tropical Diseases",
    url: "https://doi.org/10.1371/journal.pntd.0010647",
    category: "Peer-Reviewed Global AI Study",
    reviewNote: "Peer-reviewed study on worldwide snake identification and clinical context.",
  },
  {
    id: "src-karnataka",
    title: "Karnataka Forest Department Snake Rescue Manual Announcement",
    organisation: "Humane World for Animals",
    url: "https://www.humaneworld.org/en/news/karnataka-forest-department-publishes",
    category: "Rescue Protocols & Policy",
    reviewNote: "Reference on humane snake rescue standards and official forest department manuals.",
  },
  {
    id: "src-savethesnakes",
    title: "Snake Conservation",
    organisation: "Save The Snakes",
    url: "https://savethesnakes.org/conservation/",
    category: "Conservation & Coexistence",
    reviewNote: "Educational reference on human-snake coexistence and habitat conservation.",
  },
];

export interface SafetyFaqItem {
  id: string;
  question: string;
  shortVerdict: string;
  answer: string;
  referenceLabel: string;
  referenceUrl: string;
}

export const SAFETY_DO_ITEMS: string[] = [
  "Keep calm and move slowly away to a safe distance if you spot a snake; never corner or crowd it.",
  "If bitten or even suspected of being bitten, seek emergency hospital medical care immediately (call 112 in India).",
  "Keep the bitten person calm, still, and reassured while arranging urgent transport to a hospital.",
  "Gently remove tight rings, bangles, watches, or tight clothing near the bite area before swelling begins.",
  "Keep the bitten limb still and comfortably supported; if available, use a loose splint that does not restrict circulation.",
  "Arrange ambulance or assisted transport. Do NOT let the person run or drive themselves to the hospital.",
  "Note the time of the bite and any symptoms to inform the attending doctor on arrival.",
];

export const SAFETY_DONT_ITEMS: string[] = [
  "Do NOT approach, touch, catch, handle, poke, provoke, or try to kill the snake.",
  "Do NOT wait for symptoms to appear or rely on this app to decide whether to go to a hospital.",
  "Do NOT cut, incise, puncture, or burn the bite site.",
  "Do NOT try to suck venom out by mouth or with suction devices.",
  "Do NOT tie a tight tourniquet, rope, or constricting band around the limb.",
  "Do NOT apply ice, herbs, oils, chemicals, electric shocks, or unproven traditional/home remedies.",
  "Do NOT rub, massage, squeeze, cut, or suck the bite site; Indian NAP guidance also advises not to wash or otherwise interfere with the wound.",
];

export const MYTH_BUSTING_FAQS: SafetyFaqItem[] = [
  {
    id: "faq-suck",
    question: "Should I suck venom?",
    shortVerdict: "No — never attempt to suck venom.",
    answer:
      "Trying to suck venom by mouth or with a suction pump does not effectively remove venom from tissues, wastes critical time, and can introduce severe infection or cause additional tissue damage. Seek urgent hospital assessment immediately.",
    referenceLabel: "WHO — Snakebite Envenoming / MedlinePlus — Snake Bites",
    referenceUrl: "https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming",
  },
  {
    id: "faq-cut",
    question: "Should I cut the wound?",
    shortVerdict: "No — never cut or incise a snakebite wound.",
    answer:
      "Cutting the bite site does not drain venom. It significantly increases the risk of severe bleeding (especially if venom affects blood clotting), nerve or tendon injury, and serious bacterial infection. Go directly to a hospital.",
    referenceLabel: "WHO — Snakebite Envenoming / MedlinePlus — Snake Bites",
    referenceUrl: "https://medlineplus.gov/ency/article/000031.htm",
  },
  {
    id: "faq-tourniquet",
    question: "Should I tie a tight tourniquet?",
    shortVerdict: "No — do not tie a tight tourniquet or constricting band.",
    answer:
      "Tight tourniquets cut off blood circulation, can cause severe local tissue death (necrosis) and gangrene, and may lead to dangerous systemic shock if suddenly released. Keep the person calm and the limb gently immobilised while reaching emergency medical care.",
    referenceLabel: "WHO — Snakebite Envenoming / NCDC India",
    referenceUrl: "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
  },
  {
    id: "faq-twice",
    question: "Can I make a snake bite me twice to become immune?",
    shortVerdict: "No — this is a dangerous myth.",
    answer:
      "Being bitten again does not create immunity and can rapidly deliver a life-threatening dose of venom. Never handle or provoke a snake. Any bite or suspected bite requires immediate medical evaluation at a hospital.",
    referenceLabel: "WHO — Snakebite Envenoming",
    referenceUrl: "https://www.who.int/news-room/fact-sheets/detail/snakebite-envenoming",
  },
  {
    id: "faq-wait",
    question: "Can I wait for symptoms?",
    shortVerdict: "No — never wait for symptoms to appear.",
    answer:
      "Serious envenoming symptoms can develop silently or after a delay, including after bites that initially appear painless or leave faint marks. Go to an emergency hospital immediately for medical observation and assessment.",
    referenceLabel: "WHO — Snakebite Envenoming / NCDC India",
    referenceUrl: "https://ncdc.mohfw.gov.in/uploads/pdf/Final_Medically%20imp%20snakes_English.pdf",
  },
  {
    id: "faq-transport",
    question: "Should the bitten person run or drive themselves to hospital?",
    shortVerdict: "No — avoid exertion and arrange assisted transport.",
    answer:
      "Keep the person calm and as still as possible. Do not let them run or drive themselves. Prefer an ambulance; if one cannot be reached promptly, arrange the safest available assisted transport without unnecessary delay. The National Action Plan for Prevention and Control of Snakebite Envenoming advises rapid, safe and as-passive-as-possible transport.",
    referenceLabel: "NCDC / MoHFW India — National Action Plan for Snakebite Envenoming",
    referenceUrl: "https://ncdc.mohfw.gov.in/wp-content/uploads/2024/07/NATIONAL-ACTION-PLAN-FOR-SNAKEBITE-ENVENOMING-NAPSE.pdf",
  },
  {
    id: "faq-catch",
    question: "Should I catch the snake for identification?",
    shortVerdict: "No — never chase, catch, handle, or kill the snake.",
    answer:
      "Attempting to catch or kill a snake frequently results in a second bite (and even recently killed snakes can retain bite reflexes). Doctors treat snakebite based on clinical signs and medical protocols; they do not need you to bring the snake.",
    referenceLabel: "WHO — Snakebite Envenoming / MedlinePlus — Snake Bites",
    referenceUrl: "https://medlineplus.gov/ency/article/000031.htm",
  },
];

export const COLOUR_OPTIONS = [
  "Black",
  "Dark Brown",
  "Tan / Light Brown",
  "Grey",
  "Olive / Green",
  "Yellow",
  "Red / Rust",
  "White / Cream",
  "Not sure",
];

export const PATTERN_OPTIONS = [
  "Solid / Uniform",
  "Crossbands / Rings",
  "Stripes",
  "Blotches / Spots / Chains",
  "Checkered / Netted",
  "Speckled",
  "Not sure",
];

export const HABITAT_OPTIONS = [
  "Garden / Rural Compound",
  "Farmland / Paddy",
  "Wetland / Pond / Stream",
  "Forest / Plantation",
  "Scrub / Open Grassland",
  "Rocky / Hill Slope",
  "Urban / Residential",
  "Not sure",
];

export const SIZE_OPTIONS = [
  "Small (under approx. 60 cm)",
  "Medium (approx. arm length to 1.5 m)",
  "Large (over approx. 1.5 m)",
  "Not sure",
];

export const WHERE_SEEN_OPTIONS = [
  "Ground",
  "Tree / Shrub",
  "Water / Wet edge",
  "Building / Wall",
  "Other",
  "Not sure",
];

export const TIME_OPTIONS = [
  "Morning",
  "Afternoon",
  "Dusk / Evening",
  "Night",
  "Not sure",
];

/** Illustrative major districts per state/UT for quick selection; users can type any district freely. */
export const MAJOR_DISTRICTS_BY_STATE: Record<string, string[]> = {
  "Andhra Pradesh": ["Visakhapatnam", "Vijayawada (NTR)", "Guntur", "Tirupati", "Kurnool", "Kakinada"],
  "Arunachal Pradesh": ["Itanagar (Papum Pare)", "Tawang", "Pasighat (East Siang)", "Ziro (Lower Subansiri)"],
  Assam: ["Kamrup Metropolitan (Guwahati)", "Jorhat", "Dibrugarh", "Silchar (Cachar)", "Tezpur (Sonitpur)"],
  Bihar: ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur", "Darbhanga", "Purnia"],
  Chhattisgarh: ["Raipur", "Bilaspur", "Durg", "Bastar (Jagdalpur)", "Korba"],
  Goa: ["North Goa", "South Goa"],
  Gujarat: ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Junagadh", "Kutch (Bhuj)"],
  Haryana: ["Gurugram", "Faridabad", "Ambala", "Hisar", "Karnal", "Rohtak"],
  "Himachal Pradesh": ["Shimla", "Kangra", "Mandi", "Kullu", "Solan"],
  Jharkhand: ["Ranchi", "East Singhbhum (Jamshedpur)", "Dhanbad", "Hazaribagh", "Deoghar"],
  Karnataka: ["Bengaluru Urban", "Mysuru", "Dakshina Kannada (Mangaluru)", "Shivamogga", "Kodagu", "Belagavi", "Udupi"],
  Kerala: ["Thiruvananthapuram", "Ernakulam", "Thrissur", "Kozhikode", "Wayanad", "Palakkad", "Idukki"],
  "Madhya Pradesh": ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain", "Hoshangabad (Narmadapuram)"],
  Maharashtra: ["Mumbai Suburban", "Pune", "Nagpur", "Nashik", "Thane", "Satara", "Ratnagiri", "Kolhapur"],
  Manipur: ["Imphal West", "Imphal East", "Churachandpur", "Thoubal"],
  Meghalaya: ["East Khasi Hills (Shillong)", "West Garo Hills (Tura)", "Ri-Bhoi"],
  Mizoram: ["Aizawl", "Lunglei", "Champhai"],
  Nagaland: ["Kohima", "Dimapur", "Mokokchung"],
  Odisha: ["Khordha (Bhubaneswar)", "Cuttack", "Puri", "Sambalpur", "Mayurbhanj", "Ganjam"],
  Punjab: ["Amritsar", "Ludhiana", "Jalandhar", "Patiala", "SAS Nagar (Mohali)"],
  Rajasthan: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer", "Bikaner"],
  Sikkim: ["Gangtok", "Namchi", "Gyalshing", "Mangan"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Nilgiris", "Tiruchirappalli", "Salem", "Kanyakumari"],
  Telangana: ["Hyderabad", "Rangareddy", "Warangal", "Nizamabad", "Khammam"],
  Tripura: ["West Tripura (Agartala)", "Gomati", "North Tripura"],
  "Uttar Pradesh": ["Lucknow", "Varanasi", "Kanpur Nagar", "Prayagraj", "Agra", "Gorakhpur", "Gautam Buddha Nagar"],
  Uttarakhand: ["Dehradun", "Nainital", "Haridwar", "Pauri Garhwal", "Udham Singh Nagar"],
  "West Bengal": ["Kolkata", "North 24 Parganas", "South 24 Parganas", "Darjeeling", "Jalpaiguri", "Paschim Bardhaman"],
  "Andaman and Nicobar Islands": ["South Andaman", "North and Middle Andaman", "Nicobar"],
  Chandigarh: ["Chandigarh"],
  "Dadra and Nagar Haveli and Daman and Diu": ["Dadra and Nagar Haveli", "Daman", "Diu"],
  Delhi: ["New Delhi", "South Delhi", "North Delhi", "West Delhi", "East Delhi"],
  "Jammu and Kashmir": ["Jammu", "Srinagar", "Udhampur", "Anantnag", "Baramulla"],
  Ladakh: ["Leh", "Kargil"],
  Lakshadweep: ["Kavaratti"],
  Puducherry: ["Puducherry", "Karaikal", "Mahe", "Yanam"],
};

