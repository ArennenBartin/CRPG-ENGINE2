import { createReplacementObjectLibrary } from "../utils/proceduralStarters";

export const asciiToPixels = (
  ascii: string,
  palette: Record<string, string>,
): string[] => {
  const lines = ascii
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const pixels: string[] = [];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const char = lines[y]?.[x] || ".";
      pixels.push(palette[char] || "transparent");
    }
  }
  return pixels;
};

const playerPattern = `
.......AABAC....
...ADEFGHGFIJA..
..ADIIIKLFMNAAA.
.AAAAIIOOOOAA...
...AAAPPPPPAA...
..AAQDARSTUAA...
..AVWAAXAYZXa...
..AXAAXXXbAcA...
..AWAAXXXAAdAA..
.AAAAAXXeXfXAA..
..AAAXXgQVhgiA..
..jAAklXhhmffA..
...AAAAAAAAAAA..
...AAAAAA.AAAA..
...AIHA...AnoAA.
...AGpA...Anpp..
`;

const playerPalette = {
  A: "#4D382D",
  B: "#903000",
  C: "#812B00",
  D: "#A03500",
  E: "#A93800",
  F: "#B63D00",
  G: "#B73D00",
  H: "#CA4300",
  I: "#B13B00",
  J: "#BA3E00",
  K: "#8F3000",
  L: "#DAB494",
  M: "#7B2900",
  N: "#D15800",
  O: "#CFCFCF",
  P: "#FFFFFF",
  Q: "#4400CD",
  R: "#FF2437",
  S: "#FF0312",
  T: "#BD0C00",
  U: "#913000",
  V: "#4100C4",
  W: "#4A00DF",
  X: "#4100C2",
  Y: "#4000C0",
  Z: "#4300CA",
  a: "#2D0087",
  b: "#941500",
  c: "#300091",
  d: "#8A0006",
  e: "#4400CB",
  f: "#4200C7",
  g: "#3F00BD",
  h: "#4300C8",
  i: "#4500CF",
  j: "#C7AD9F",
  k: "#3D00B6",
  l: "#35009E",
  m: "#3F00BC",
  n: "#963200",
  o: "#AD3A00",
  p: "#C24100",
};

const familiarSpritePalette = {
  K: "#4D382D",
  B: "#2A1718",
  S: "#DAB494",
  s: "#C7AD9F",
  W: "#FFFFFF",
  w: "#CFCFCF",
  R: "#C24100",
  r: "#8A0006",
  Y: "#F3B341",
  y: "#AD3A00",
  P: "#4100C2",
  p: "#4A00DF",
  X: "#4A00DF",
  H: "#163F2B",
  h: "#22633E",
  Q: "#7CFF8A",
  G: "#E6B657",
  M: "#FF2437",
  D: "#1A1620",
  k: "#100D14",
  L: "#7B2900",
  C: "#70E8FF",
  c: "#D6FFFF",
  E: "#D6FFFF",
  F: "#B9F8FF",
  O: "#CFCFCF",
  T: "#237C86",
  t: "#07141C",
};

const aldricPattern = `
.....KKKWWKK....
....KWWWWWWK....
...KWWssSWWK....
..KKWSSSSSWK....
..KWWSSYSSWK....
..KWSBBBSWWK....
...KWSSSSWK.....
..KKKRRRRKKK....
.KRRRYYYYRRK....
.KRRyYYYYyRK....
.KRRRrRRRRRK....
..KRRRRRRRK.....
...KRRRRRK......
...KBK..KBK.....
..KKK....KKK....
................
`;

const nessaPattern = `
.....KKHHKK.....
....KHHHHHHK....
...KHHHhHHHK....
..KKHSSSSHHK....
..KHSSQSSQSK....
..KHSSsSSSHK....
...KHSSSSHK.....
..KKKPPPPKKK....
.KPPPpGGpPPK....
.KPPPpGGpPPK....
.KPPPMrMPPPK....
..KPPPPPPPK.....
...KPPPPPK......
...KBK..KBK.....
..KKK....KKK....
................
`;

const merchantPattern = `
.....KKYYYK.....
....KYYYYYYK....
...KYYyYYYyK....
..KKYSSSSYKK....
..KYSSBSSBYK....
..KYSSsSSSYK....
...KYYSSYYK.....
..KKKLLLLKKK....
.KLLLLYLLLLK....
.KLLLYYYLLLK....
.KLLLkLLLkLK....
..KLLLLLLLK.....
...KLLLLLK......
...KBK..KBK.....
..KKK....KKK....
................
`;

const ghostPattern = `
................
.....KKCCCCK....
....KCFFFFCK....
...KCFFcFFCCK...
..KCDFCCFCDCK...
..KCFFDDFFCCK...
...KCCFFFFCK....
..KKKCCCCKKK....
.KCCCCFCCCCK....
.KCCCDDDCCCK....
.KCC.CCC.CCK....
..KCC..CCCK.....
...KC....CK.....
....K....K......
................
................
`;

const mouthstonePattern = `
................
......KKKK......
.....KDDDDK.....
.....KDPDDK.....
....KDDPDDK.....
....KDDPDDK.....
....KDDPDDK.....
....KDDCDDK.....
....KDDCDDK.....
....KDDPDDK.....
...KKDDPDDKK....
..KKKDDPDDKKK...
..KDDDDDDDDK....
..KDDD..DDDK....
.KKDD....DDKK...
................
`;

const witnessPattern = `
................
......KKKK......
.....KOOOOK.....
....KOOOOOOK....
....KOSSSOK.....
.....KSSK.......
....KOKKOK......
...KOOOOROK.....
..KOOORRROOK....
..KOOOOROOOK....
...KOOOOOOK.....
....KOOOOOK.....
...KOO..OOK.....
..KKO....OKK....
................
................
`;

const candlePattern = `
................
................
......Y.........
.....YYY........
......R.........
.....KPK........
.....KPK........
.....KPK........
....KPPPK.......
....KPPPK.......
.....KKK........
.....KDK........
....KDDDK.......
................
................
................
`;

const riteRemnantPattern = `
......KKPK......
.....KPPPPK.....
....KPpMMpPK....
...KPPMrrMPPK...
..KKPPrRrPPKK...
..KPPPXPPXPPK...
...KPXXPXXPK....
..KKPPPMMPKK....
.KPPPPPPPPPK....
.KPPPDPPDPPK....
.KPPP.PPP.PK....
..KPP..PPK......
...KP....K......
................
................
................
`;

const glassRemnantPattern = `
.......KK.......
......KCCK......
.....KCFFK......
....KCCFFCK.....
...KCFFcFFCK....
..KKCFFFCFKK....
..KCFFCFFFFK....
...KCCFFCCK.....
..KCCFFFFCCK....
.KCCFDDDFCCK....
.KCC.CFFC.CK....
..KCF..FCK......
...K....K.......
................
................
................
`;

const drownedEchoPattern = `
.....KKTTKK.....
....KTTTTTTK....
...KTTtTTTtK....
..KTTSSsSTTK....
..KTSDDDSTTK....
..KTTSSsSTTK....
...KTTTSTTK.....
..KKKCCCCKKK....
.KCCCCTTCCCK....
.KCCCtTTtCCK....
.KCCC.CCC.CK....
..KCC..CCK......
...KC....K......
................
................
................
`;

export const spriteLibraryPresets = [
  {
    id: "spr_hero",
    display_name: "Player Intercessor",
    width: 16,
    height: 16,
    pixels: asciiToPixels(playerPattern, playerPalette),
  },
  {
    id: "spr_aldric",
    display_name: "Brother Aldric",
    width: 16,
    height: 16,
    pixels: asciiToPixels(aldricPattern, familiarSpritePalette),
  },
  {
    id: "spr_nessa",
    display_name: "Acolyte Nessa",
    width: 16,
    height: 16,
    pixels: asciiToPixels(nessaPattern, familiarSpritePalette),
  },
  {
    id: "spr_merchant",
    display_name: "Supply Provisioner",
    width: 16,
    height: 16,
    pixels: asciiToPixels(merchantPattern, familiarSpritePalette),
  },
  {
    id: "spr_ghost",
    display_name: "Cyberghost",
    width: 16,
    height: 16,
    pixels: asciiToPixels(ghostPattern, familiarSpritePalette),
  },
  {
    id: "spr_mouthstone",
    display_name: "Mouthstone Gate",
    width: 16,
    height: 16,
    pixels: asciiToPixels(mouthstonePattern, familiarSpritePalette),
  },
  {
    id: "spr_witness",
    display_name: "Bleeding Witness",
    width: 16,
    height: 16,
    pixels: asciiToPixels(witnessPattern, familiarSpritePalette),
  },
  {
    id: "spr_candle",
    display_name: "Save Candle",
    width: 16,
    height: 16,
    pixels: asciiToPixels(candlePattern, familiarSpritePalette),
  },
  {
    id: "spr_rite_remnant",
    display_name: "Rite Remnant",
    width: 16,
    height: 16,
    pixels: asciiToPixels(riteRemnantPattern, familiarSpritePalette),
  },
  {
    id: "spr_glass_remnant",
    display_name: "Glass Remnant",
    width: 16,
    height: 16,
    pixels: asciiToPixels(glassRemnantPattern, familiarSpritePalette),
  },
  {
    id: "spr_drowned_echo",
    display_name: "Drowned Echo",
    width: 16,
    height: 16,
    pixels: asciiToPixels(drownedEchoPattern, familiarSpritePalette),
  },
];

const legacyObjectLibraryPresets = [
  {
    id: "obj_wall_brick",
    display_name: "Black-Star Church Wall",
    category: "structure",
    tags: ["tile", "wall"],
    origin: "center_floor",
    bounds: [1, 2.4, 1],
    materials: ["#241D20", "#4D382D", "#8A3A22", "#CFCFCF"],
    parts: [
      {
        shape: "box",
        name: "dark_stone_core",
        position: [0, 1.1, 0],
        size: [1, 2.2, 1],
        rotation: [0, 0, 0],
        material: "#241D20",
      },
      {
        shape: "box",
        name: "front_blood_brick",
        position: [-0.24, 1.55, 0.51],
        size: [0.38, 0.18, 0.04],
        rotation: [0, 0, 0],
        material: "#8A3A22",
      },
      {
        shape: "box",
        name: "front_old_brick",
        position: [0.28, 0.85, 0.51],
        size: [0.42, 0.18, 0.04],
        rotation: [0, 0, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "left_buttress",
        position: [-0.44, 1.05, 0],
        size: [0.12, 2.1, 1.08],
        rotation: [0, 0, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "right_buttress",
        position: [0.44, 1.05, 0],
        size: [0.12, 2.1, 1.08],
        rotation: [0, 0, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "pale_lintel",
        position: [0, 2.23, 0],
        size: [1.08, 0.12, 1.08],
        rotation: [0, 0, 0],
        material: "#CFCFCF",
      },
      {
        shape: "box",
        name: "black_star_cap",
        position: [0, 2.34, 0],
        size: [0.82, 0.08, 0.82],
        rotation: [0, 0, 0],
        material: "#110E13",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_floor_stone",
    display_name: "Veined Marble Pathway",
    category: "structure",
    tags: ["tile", "floor"],
    origin: "center_floor",
    bounds: [1, 0.1, 1],
    materials: ["#D8D1C8", "#F4EFE7", "#A89F97", "#70E8FF", "#8A0006"],
    parts: [
      {
        shape: "box",
        name: "marble_base",
        position: [0, 0.025, 0],
        size: [1, 0.05, 1],
        rotation: [0, 0, 0],
        material: "#D8D1C8",
      },
      {
        shape: "box",
        name: "polished_center",
        position: [-0.08, 0.06, -0.04],
        size: [0.78, 0.018, 0.72],
        rotation: [0, 0.03, 0],
        material: "#F4EFE7",
      },
      {
        shape: "box",
        name: "grey_vein_long",
        position: [-0.22, 0.075, 0.04],
        size: [0.7, 0.012, 0.045],
        rotation: [0, 0.48, 0],
        material: "#A89F97",
      },
      {
        shape: "box",
        name: "grey_vein_short",
        position: [0.28, 0.08, -0.22],
        size: [0.35, 0.012, 0.035],
        rotation: [0, -0.36, 0],
        material: "#A89F97",
      },
      {
        shape: "box",
        name: "glass_inlay",
        position: [0.32, 0.09, 0.28],
        size: [0.12, 0.012, 0.36],
        rotation: [0, -0.42, 0],
        material: "#70E8FF",
      },
      {
        shape: "box",
        name: "blood_hairline",
        position: [-0.34, 0.092, -0.3],
        size: [0.2, 0.01, 0.025],
        rotation: [0, 0.2, 0],
        material: "#8A0006",
      },
    ],
    collision: { profile: "none", footprint: [[0, 0]] },
    is_walkable: true,
  },
  {
    id: "obj_floor_dirt",
    display_name: "Black Soil Floor",
    category: "structure",
    tags: ["tile", "floor"],
    origin: "center_floor",
    bounds: [1, 0.1, 1],
    materials: ["#1F1815", "#4D382D", "#34251E"],
    parts: [
      {
        shape: "box",
        name: "soil_base",
        position: [0, 0.02, 0],
        size: [1, 0.04, 1],
        rotation: [0, 0, 0],
        material: "#1F1815",
      },
      {
        shape: "box",
        name: "burial_pebble",
        position: [0.3, 0.05, -0.28],
        size: [0.14, 0.02, 0.12],
        rotation: [0, 0, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "root_mark",
        position: [-0.2, 0.055, 0.25],
        size: [0.42, 0.018, 0.08],
        rotation: [0, 0.45, 0],
        material: "#34251E",
      },
    ],
    collision: { profile: "none", footprint: [[0, 0]] },
    is_walkable: true,
  },
  {
    id: "obj_wall_stone",
    display_name: "Old Stone Wall",
    category: "structure",
    tags: ["tile", "wall"],
    origin: "center_floor",
    bounds: [1, 1.8, 1],
    materials: ["#2E2F37", "#4D382D", "#70E8FF"],
    parts: [
      {
        shape: "box",
        name: "rough_core",
        position: [0, 0.9, 0],
        size: [1, 1.8, 1],
        rotation: [0, 0, 0],
        material: "#2E2F37",
      },
      {
        shape: "box",
        name: "mortar_gash",
        position: [0, 1.2, 0.51],
        size: [0.7, 0.08, 0.03],
        rotation: [0, 0.2, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "glass_vein",
        position: [-0.32, 0.65, 0.52],
        size: [0.08, 0.55, 0.03],
        rotation: [0, 0, 0.2],
        material: "#70E8FF",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_floor_wood",
    display_name: "Dark Wooden Floor",
    category: "structure",
    tags: ["tile", "floor"],
    origin: "center_floor",
    bounds: [1, 0.1, 1],
    materials: ["#3B2117", "#5A3320"],
    parts: [
      {
        shape: "box",
        name: "board_left",
        position: [-0.26, 0.025, 0],
        size: [0.48, 0.05, 1],
        rotation: [0, 0, 0],
        material: "#3B2117",
      },
      {
        shape: "box",
        name: "board_right",
        position: [0.25, 0.025, 0],
        size: [0.48, 0.05, 1],
        rotation: [0, 0, 0],
        material: "#5A3320",
      },
    ],
    collision: { profile: "none", footprint: [[0, 0]] },
    is_walkable: true,
  },
  {
    id: "obj_water",
    display_name: "Black River Water",
    category: "structure",
    tags: ["tile", "water"],
    origin: "center_floor",
    bounds: [1, 0.1, 1],
    materials: ["#07141C", "#237C86", "#8A0006"],
    parts: [
      {
        shape: "box",
        name: "dark_surface",
        position: [0, 0.01, 0],
        size: [1, 0.02, 1],
        rotation: [0, 0, 0],
        material: "#07141C",
      },
      {
        shape: "box",
        name: "river_sheen",
        position: [-0.16, 0.03, 0.12],
        size: [0.72, 0.01, 0.08],
        rotation: [0, 0.3, 0],
        material: "#237C86",
      },
      {
        shape: "box",
        name: "blood_thread",
        position: [0.24, 0.035, -0.22],
        size: [0.34, 0.01, 0.05],
        rotation: [0, -0.35, 0],
        material: "#8A0006",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_mouthstone_gate",
    display_name: "Mouthstone Exile Gate",
    category: "setpiece",
    tags: ["prop", "setpiece", "interactable"],
    origin: "center_floor",
    bounds: [3, 4.2, 3],
    materials: ["#100D14", "#1A1620", "#4D382D", "#4100C2", "#70E8FF"],
    parts: [
      {
        shape: "box",
        name: "buried_base",
        position: [0, 0.12, 0],
        size: [3.2, 0.24, 2.1],
        rotation: [0, 0, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "left_black_slab",
        position: [-0.62, 2.05, 0],
        size: [0.9, 4.1, 0.72],
        rotation: [0, 0, -0.04],
        material: "#100D14",
      },
      {
        shape: "box",
        name: "right_black_slab",
        position: [0.62, 2.05, 0],
        size: [0.9, 4.1, 0.72],
        rotation: [0, 0, 0.04],
        material: "#100D14",
      },
      {
        shape: "box",
        name: "inner_split",
        position: [0, 2.1, 0.39],
        size: [0.18, 3.55, 0.06],
        rotation: [0, 0, 0],
        material: "#4100C2",
      },
      {
        shape: "box",
        name: "cold_edge",
        position: [0.03, 2.4, 0.43],
        size: [0.05, 2.4, 0.04],
        rotation: [0, 0, 0.08],
        material: "#70E8FF",
      },
      {
        shape: "box",
        name: "left_foot",
        position: [-1.25, 0.35, 0.2],
        size: [0.75, 0.42, 1.2],
        rotation: [0, 0.14, 0],
        material: "#1A1620",
      },
      {
        shape: "box",
        name: "right_foot",
        position: [1.25, 0.35, -0.15],
        size: [0.75, 0.42, 1.2],
        rotation: [0, -0.14, 0],
        material: "#1A1620",
      },
    ],
    collision: {
      profile: "custom_footprint",
      footprint: [
        [-1, -1],
        [0, -1],
        [1, -1],
        [-1, 0],
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
      ],
    },
    is_walkable: false,
  },
  {
    id: "obj_bleeding_witness",
    display_name: "Bleeding Witness Statue",
    category: "setpiece",
    tags: ["prop", "setpiece", "interactable"],
    origin: "center_floor",
    bounds: [3, 3.2, 2],
    materials: ["#CFCFCF", "#8A0006", "#4D382D", "#100D14"],
    parts: [
      {
        shape: "box",
        name: "lower_plinth",
        position: [0, 0.16, 0],
        size: [2.8, 0.32, 1.6],
        rotation: [0, 0, 0],
        material: "#4D382D",
      },
      {
        shape: "box",
        name: "upper_plinth",
        position: [0, 0.48, 0],
        size: [2.0, 0.3, 1.15],
        rotation: [0, 0, 0],
        material: "#CFCFCF",
      },
      {
        shape: "box",
        name: "robe_mass",
        position: [0, 1.35, 0],
        size: [0.72, 1.45, 0.45],
        rotation: [0, 0, 0],
        material: "#CFCFCF",
      },
      {
        shape: "sphere",
        name: "head",
        position: [0, 2.2, 0],
        size: [0.5, 0.5, 0.5],
        rotation: [0, 0, 0],
        material: "#CFCFCF",
      },
      {
        shape: "box",
        name: "left_arm",
        position: [-0.55, 1.65, 0.02],
        size: [0.72, 0.18, 0.22],
        rotation: [0, 0, -0.3],
        material: "#CFCFCF",
      },
      {
        shape: "box",
        name: "right_arm",
        position: [0.55, 1.65, 0.02],
        size: [0.72, 0.18, 0.22],
        rotation: [0, 0, 0.3],
        material: "#CFCFCF",
      },
      {
        shape: "box",
        name: "blood_from_face",
        position: [0.08, 1.86, 0.25],
        size: [0.08, 0.82, 0.05],
        rotation: [0, 0, -0.08],
        material: "#8A0006",
      },
      {
        shape: "box",
        name: "blood_on_plinth",
        position: [0.35, 0.68, 0.58],
        size: [0.62, 0.08, 0.08],
        rotation: [0, -0.2, 0],
        material: "#8A0006",
      },
      {
        shape: "ring",
        name: "dark_halo",
        position: [0, 2.2, -0.12],
        size: [1.0, 0.04, 1.0],
        segments: 18,
        rotation: [0, 0, 0],
        material: "#100D14",
      },
    ],
    collision: {
      profile: "custom_footprint",
      footprint: [
        [-1, 0],
        [0, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
      ],
    },
    is_walkable: false,
  },
  {
    id: "obj_tree",
    display_name: "Pine Tree",
    category: "nature",
    tags: ["prop", "nature"],
    origin: "center_floor",
    bounds: [0.8, 1.4, 0.8],
    materials: ["#4a3c31", "#2d5a27"],
    parts: [
      {
        shape: "box",
        name: "trunk",
        position: [0, -0.25, 0],
        size: [0.3, 0.5, 0.3],
        rotation: [0, 0, 0],
        material: "#4a3c31",
      },
      {
        shape: "box",
        name: "leaves1",
        position: [0, 0.25, 0],
        size: [0.8, 0.5, 0.8],
        rotation: [0, 0, 0],
        material: "#2d5a27",
      },
      {
        shape: "box",
        name: "leaves2",
        position: [0, 0.75, 0],
        size: [0.6, 0.5, 0.6],
        rotation: [0, 0, 0],
        material: "#2d5a27",
      },
      {
        shape: "box",
        name: "leaves3",
        position: [0, 1.15, 0],
        size: [0.4, 0.5, 0.4],
        rotation: [0, 0, 0],
        material: "#2d5a27",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_bush",
    display_name: "Thick Bush",
    category: "nature",
    tags: ["prop", "nature"],
    origin: "center_floor",
    bounds: [0.6, 0.6, 0.6],
    materials: ["#2d5a27"],
    parts: [
      {
        shape: "box",
        name: "leaves1",
        position: [0, 0.3, 0],
        size: [0.6, 0.6, 0.6],
        rotation: [0, 0, 0],
        material: "#2d5a27",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_pew",
    display_name: "Wooden Pew",
    category: "prop",
    tags: ["prop", "furniture"],
    origin: "center_floor",
    bounds: [1, 0.7, 0.6],
    materials: ["#3d2817"],
    parts: [
      {
        shape: "box",
        name: "seat",
        position: [0, 0.25, -0.05],
        size: [0.95, 0.1, 0.4],
        rotation: [0, 0, 0],
        material: "#3d2817",
      },
      {
        shape: "box",
        name: "backrest",
        position: [0, 0.45, -0.2],
        size: [0.95, 0.4, 0.1],
        rotation: [0, 0, 0],
        material: "#3d2817",
      },
      {
        shape: "box",
        name: "leg1",
        position: [-0.4, 0.1, 0],
        size: [0.1, 0.2, 0.5],
        rotation: [0, 0, 0],
        material: "#3d2817",
      },
      {
        shape: "box",
        name: "leg2",
        position: [0.4, 0.1, 0],
        size: [0.1, 0.2, 0.5],
        rotation: [0, 0, 0],
        material: "#3d2817",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_podium",
    display_name: "Reading Podium",
    category: "prop",
    tags: ["prop", "furniture"],
    origin: "center_floor",
    bounds: [0.6, 1.2, 0.6],
    materials: ["#543b23", "#ffffff"],
    parts: [
      {
        shape: "cylinder",
        name: "base",
        position: [0, 0.5, 0],
        size: [0.2, 1.0],
        rotation: [0, 0, 0],
        material: "#543b23",
      },
      {
        shape: "box",
        name: "foot",
        position: [0, 0.05, 0],
        size: [0.5, 0.1, 0.5],
        rotation: [0, 0, 0],
        material: "#543b23",
      },
      {
        shape: "box",
        name: "top",
        position: [0, 1.05, 0],
        size: [0.6, 0.1, 0.4],
        rotation: [0.3, 0, 0],
        material: "#543b23",
      },
      {
        shape: "box",
        name: "book",
        position: [0, 1.12, 0],
        size: [0.4, 0.05, 0.3],
        rotation: [0.3, 0, 0],
        material: "#ffffff",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_chest",
    display_name: "Treasure Chest",
    category: "prop",
    tags: ["prop", "container"],
    origin: "center_floor",
    bounds: [0.6, 0.5, 0.4],
    materials: ["#8b5a2b", "#4a3c31"],
    parts: [
      {
        shape: "box",
        name: "base",
        position: [0, -0.2, 0],
        size: [0.6, 0.4, 0.4],
        rotation: [0, 0, 0],
        material: "#8b5a2b",
      },
      {
        shape: "box",
        name: "lid",
        position: [0, 0.05, 0],
        size: [0.62, 0.1, 0.42],
        rotation: [0, 0, 0],
        material: "#4a3c31",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_barrel",
    display_name: "Wooden Barrel",
    category: "prop",
    tags: ["prop", "container"],
    origin: "center_floor",
    bounds: [0.42, 0.6, 0.42],
    materials: ["#8b5a2b", "#222222"],
    parts: [
      {
        shape: "box",
        name: "base",
        position: [0, -0.2, 0],
        size: [0.4, 0.6, 0.4],
        rotation: [0, 0, 0],
        material: "#8b5a2b",
      },
      {
        shape: "box",
        name: "ring1",
        position: [0, 0.0, 0],
        size: [0.42, 0.05, 0.42],
        rotation: [0, 0, 0],
        material: "#222222",
      },
      {
        shape: "box",
        name: "ring2",
        position: [0, -0.4, 0],
        size: [0.42, 0.05, 0.42],
        rotation: [0, 0, 0],
        material: "#222222",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_table",
    display_name: "Wooden Table",
    category: "prop",
    tags: ["prop", "furniture"],
    origin: "center_floor",
    bounds: [0.8, 0.6, 0.6],
    materials: ["#6b4423"],
    parts: [
      {
        shape: "box",
        name: "top",
        position: [0, 0.2, 0],
        size: [0.8, 0.1, 0.6],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "leg1",
        position: [-0.35, -0.15, -0.25],
        size: [0.1, 0.6, 0.1],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "leg2",
        position: [0.35, -0.15, -0.25],
        size: [0.1, 0.6, 0.1],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "leg3",
        position: [-0.35, -0.15, 0.25],
        size: [0.1, 0.6, 0.1],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "leg4",
        position: [0.35, -0.15, 0.25],
        size: [0.1, 0.6, 0.1],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_grass_tuft",
    display_name: "Grass Tuft",
    category: "nature",
    tags: ["prop", "nature", "grass"],
    origin: "center_floor",
    bounds: [0.6, 0.4, 0.6],
    materials: ["#2d5a27", "#3c7a33"],
    parts: [
      {
        shape: "box",
        name: "blade1",
        position: [-0.1, -0.4, 0],
        size: [0.05, 0.3, 0.05],
        rotation: [0, 0, 0.2],
        material: "#2d5a27",
      },
      {
        shape: "box",
        name: "blade2",
        position: [0.1, -0.35, 0.1],
        size: [0.05, 0.4, 0.05],
        rotation: [0, 0, -0.1],
        material: "#3c7a33",
      },
      {
        shape: "box",
        name: "blade3",
        position: [0, -0.3, -0.1],
        size: [0.05, 0.5, 0.05],
        rotation: [0.1, 0, 0],
        material: "#2d5a27",
      },
    ],
    collision: { profile: "none", footprint: [[0, 0]] },
    is_walkable: true,
  },
  {
    id: "obj_dead_tree",
    display_name: "Dead Tree",
    category: "nature",
    tags: ["prop", "nature"],
    origin: "center_floor",
    bounds: [0.8, 1.4, 0.8],
    materials: ["#3a332d", "#4f453c"],
    parts: [
      {
        shape: "box",
        name: "trunk",
        position: [0, -0.25, 0],
        size: [0.2, 0.8, 0.2],
        rotation: [0, 0, 0],
        material: "#3a332d",
      },
      {
        shape: "box",
        name: "branch1",
        position: [0.2, 0.2, 0],
        size: [0.4, 0.1, 0.1],
        rotation: [0, 0, 0.5],
        material: "#4f453c",
      },
      {
        shape: "box",
        name: "branch2",
        position: [-0.15, 0.4, 0.15],
        size: [0.3, 0.1, 0.1],
        rotation: [0.3, -0.5, -0.3],
        material: "#4f453c",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_fence_stone",
    display_name: "Stone Fence",
    category: "structure",
    tags: ["prop", "fence"],
    origin: "center_floor",
    bounds: [1, 0.6, 0.4],
    materials: ["#545454", "#666666"],
    parts: [
      {
        shape: "box",
        name: "base",
        position: [0, -0.2, 0],
        size: [1, 0.6, 0.25],
        rotation: [0, 0, 0],
        material: "#545454",
      },
      {
        shape: "box",
        name: "cap",
        position: [0, 0.15, 0],
        size: [1, 0.1, 0.35],
        rotation: [0, 0, 0],
        material: "#666666",
      },
      {
        shape: "box",
        name: "pillar1",
        position: [-0.4, 0, 0],
        size: [0.2, 0.8, 0.3],
        rotation: [0, 0, 0],
        material: "#666666",
      },
      {
        shape: "box",
        name: "pillar2",
        position: [0.4, 0, 0],
        size: [0.2, 0.8, 0.3],
        rotation: [0, 0, 0],
        material: "#666666",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_lantern_post",
    display_name: "Lantern Post",
    category: "prop",
    tags: ["prop", "light"],
    origin: "center_floor",
    bounds: [0.4, 1.5, 0.4],
    materials: ["#2d2d2d", "#ffdd77"],
    parts: [
      {
        shape: "box",
        name: "pole",
        position: [0, 0, 0],
        size: [0.1, 1.2, 0.1],
        rotation: [0, 0, 0],
        material: "#2d2d2d",
      },
      {
        shape: "box",
        name: "base",
        position: [0, -0.45, 0],
        size: [0.3, 0.1, 0.3],
        rotation: [0, 0, 0],
        material: "#2d2d2d",
      },
      {
        shape: "box",
        name: "lantern",
        position: [0, 0.7, 0],
        size: [0.25, 0.35, 0.25],
        rotation: [0, 0, 0],
        material: "#ffdd77", // Emissive color basically
      },
      {
        shape: "box",
        name: "roof",
        position: [0, 0.9, 0],
        size: [0.35, 0.1, 0.35],
        rotation: [0, 0, 0],
        material: "#2d2d2d",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
  {
    id: "obj_well",
    display_name: "Stone Well",
    category: "prop",
    tags: ["prop", "structure"],
    origin: "center_floor",
    bounds: [0.8, 1, 0.8],
    materials: ["#4a4a4a", "#6b4423", "#1e1e1e"],
    parts: [
      {
        shape: "cylinder",
        name: "base",
        position: [0, -0.2, 0],
        size: [0.4, 0.6],
        rotation: [0, 0, 0],
        material: "#4a4a4a",
      },
      {
        shape: "cylinder",
        name: "hole",
        position: [0, 0.05, 0],
        size: [0.3, 0.1],
        rotation: [0, 0, 0],
        material: "#1e1e1e",
      },
      {
        shape: "box",
        name: "post1",
        position: [0.35, 0.2, 0],
        size: [0.1, 1.0, 0.1],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "post2",
        position: [-0.35, 0.2, 0],
        size: [0.1, 1.0, 0.1],
        rotation: [0, 0, 0],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "roof1",
        position: [0.2, 0.8, 0],
        size: [0.5, 0.1, 0.6],
        rotation: [0, 0, 0.4],
        material: "#6b4423",
      },
      {
        shape: "box",
        name: "roof2",
        position: [-0.2, 0.8, 0],
        size: [0.5, 0.1, 0.6],
        rotation: [0, 0, -0.4],
        material: "#6b4423",
      },
    ],
    collision: { profile: "single", footprint: [[0, 0]] },
    is_walkable: false,
  },
];

export const objectLibraryPresets = createReplacementObjectLibrary();
