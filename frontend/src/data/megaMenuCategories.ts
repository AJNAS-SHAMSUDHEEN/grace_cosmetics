export interface MegaMenuLink {
  label: string;
  to: string;
}

export interface MegaMenuColumn {
  heading: string;
  to: string;
  items: MegaMenuLink[];
}

export interface TopCategoryNav {
  id: string;
  label: string;
  to: string;
  columns: MegaMenuColumn[];
}

export const MEGA_MENU_CATEGORIES: TopCategoryNav[] = [
  {
    id: 'skincare',
    label: 'SKIN CARE',
    to: '/catalog?category=Skincare',
    columns: [
      {
        heading: 'Serums & Ampoules',
        to: '/catalog?category=Serums',
        items: [
          { label: 'Glutathione Glow Serums', to: '/catalog?search=Glutathione' },
          { label: 'Vitamin C Brightening', to: '/catalog?search=Vita' },
          { label: 'PDRN Capsule Serums', to: '/catalog?search=PDRN' },
          { label: 'Azelaic Acid Serums', to: '/catalog?search=Azelaic' },
          { label: 'Hyaluronic Hydration', to: '/catalog?search=Hyaluronic' },
          { label: 'Collagen Booster Drops', to: '/catalog?search=Collagen' },
        ],
      },
      {
        heading: 'Toners & Pads',
        to: '/catalog?category=Skincare',
        items: [
          { label: 'Dark Spot Toner Pads', to: '/catalog?search=Pad' },
          { label: 'Heartleaf 77% Toners', to: '/catalog?search=Heartleaf' },
          { label: 'Rice Milky Toners', to: '/catalog?search=Rice' },
          { label: 'Peach Essence Toners', to: '/catalog?search=Peach' },
          { label: 'Zero Pore Pads & Toners', to: '/catalog?search=Zero%20Pore' },
        ],
      },
      {
        heading: 'Moisturizers & Creams',
        to: '/catalog?category=Moisturizers',
        items: [
          { label: 'Barrier Reboot Creams', to: '/catalog?search=Barrier' },
          { label: 'TXA Niacinamide Creams', to: '/catalog?search=TXA' },
          { label: 'Kojic Turmeric Creams', to: '/catalog?search=Kojic' },
          { label: 'Water Gel Moisturizers', to: '/catalog?search=Water%20Gel' },
          { label: 'Daily Soothing Lotions', to: '/catalog?search=Lotion' },
        ],
      },
      {
        heading: 'Sun Protection',
        to: '/catalog?category=Sunscreen',
        items: [
          { label: 'SPF50+ PA++++ Sunscreens', to: '/catalog?category=Sunscreen' },
          { label: 'Zero-Cast Sun Creams', to: '/catalog?search=Zero-Cast' },
          { label: 'Invisible Matte SPF 50', to: '/catalog?search=Matte' },
          { label: 'Hydrating Sun Serums', to: '/catalog?search=Sun%20Serum' },
          { label: 'Pink Tone-Up Sun Care', to: '/catalog?search=Tone%20Up' },
        ],
      },
      {
        heading: 'Mists & Routines',
        to: '/catalog?search=Mist',
        items: [
          { label: 'PDRN Serum Mists', to: '/catalog?search=Mist' },
          { label: 'Brightening Duo Sets', to: '/catalog?search=Duo' },
          { label: 'Retinol Renewal Care', to: '/catalog?search=Retinol' },
        ],
      },
    ],
  },
  {
    id: 'face-care',
    label: 'FACE CARE',
    to: '/catalog?category=Cleansers',
    columns: [
      {
        heading: 'Facial Cleansers',
        to: '/catalog?category=Cleansers',
        items: [
          { label: 'Deep Pore Cleansing Foam', to: '/catalog?search=Foam' },
          { label: 'Heartleaf Cleansing Oil', to: '/catalog?search=Cleansing%20Oil' },
          { label: 'Hydrating Gel Cleansers', to: '/catalog?search=Gel%20Cleanser' },
          { label: 'Enzyme Cleansing Powder', to: '/catalog?search=Powder' },
          { label: 'Kojic Purifying Cleansers', to: '/catalog?search=Purifying' },
        ],
      },
      {
        heading: 'Masks & Wraps',
        to: '/catalog?category=Face%20Masks',
        items: [
          { label: 'Overnight Wrapping Masks', to: '/catalog?search=Wrapping' },
          { label: 'Overnight Jelly Masks', to: '/catalog?search=Overnight' },
          { label: 'Blackhead Clay Mud Masks', to: '/catalog?search=Mud%20Mask' },
          { label: 'Soothing Sheet Masks', to: '/catalog?search=Ampoule%20Mask' },
          { label: 'Cooling Slim Masks', to: '/catalog?search=Cool%20Slim' },
        ],
      },
      {
        heading: 'Pore & Blemish Care',
        to: '/catalog?concern=Acne',
        items: [
          { label: 'Acne & Blemish Relief', to: '/catalog?concern=Acne' },
          { label: 'Succinic Peeling Pads', to: '/catalog?search=Succinic' },
          { label: 'Exosome Pore Shots', to: '/catalog?search=Exosome' },
          { label: 'Zero Pore Treatments', to: '/catalog?search=Zero%20Pore' },
        ],
      },
      {
        heading: 'Brightening & Spots',
        to: '/catalog?concern=Pigmentation',
        items: [
          { label: 'Dark Spot Correctors', to: '/catalog?concern=Pigmentation' },
          { label: 'Niacinamide 10 + TXA 4', to: '/catalog?search=TXA' },
          { label: 'Green Lemon Vita C', to: '/catalog?search=Lemon' },
          { label: 'Peel Shot Resurfacing', to: '/catalog?search=Peel%20Shot' },
        ],
      },
      {
        heading: 'Anti-Aging & Firming',
        to: '/catalog?concern=Wrinkles',
        items: [
          { label: 'Triple Collagen Care', to: '/catalog?search=Triple%20Collagen' },
          { label: 'Jericho Rose Bifida', to: '/catalog?search=Jericho' },
          { label: 'Retinol 0.3% Serums', to: '/catalog?search=Retinol' },
          { label: 'Neck & Jawline Creams', to: '/catalog?search=Neck' },
        ],
      },
    ],
  },
  {
    id: 'eye-care',
    label: 'EYE CARE',
    to: '/catalog?search=Eye',
    columns: [
      {
        heading: 'Eye Creams',
        to: '/catalog?search=Eye%20Cream',
        items: [
          { label: 'PDRN Caffeine Eye Cream', to: '/catalog?search=Caffeine%20Eye' },
          { label: 'Retinol 0.1% Eye Cream', to: '/catalog?search=Retinol%200.1' },
          { label: 'Pink Peptide Eye Cream', to: '/catalog?search=Peptide%20Eye' },
        ],
      },
      {
        heading: 'Hydrogel Eye Patches',
        to: '/catalog?search=Eye%20Patch',
        items: [
          { label: 'Glutathione Kojic Eye Patch', to: '/catalog?search=Kojic%20Acid%20Eye' },
          { label: 'PDRN Retinal Eye Patch', to: '/catalog?search=Retinal%20Eye' },
          { label: 'Under-Eye Dark Circle Care', to: '/catalog?search=Eye' },
        ],
      },
      {
        heading: 'Targeted Concerns',
        to: '/catalog?search=Eye',
        items: [
          { label: 'Under-Eye Puffiness', to: '/catalog?search=Puffiness' },
          { label: 'Fine Lines & Firmness', to: '/catalog?concern=Wrinkles' },
          { label: 'Brightening & Radiance', to: '/catalog?concern=Dull%20skin' },
        ],
      },
    ],
  },
  {
    id: 'hair-care',
    label: 'HAIR CARE',
    to: '/catalog?search=Skala',
    columns: [
      {
        heading: '2-in-1 Treatment Creams',
        to: '/catalog?search=Skala',
        items: [
          { label: 'Skala Strawberry Cream', to: '/catalog?search=Strawberry' },
          { label: 'Skala Brasil Babosa (Aloe)', to: '/catalog?search=Babosa' },
          { label: 'Skala Divino Potão & Potinho', to: '/catalog?search=Divino' },
          { label: 'Skala Óleo de Argan', to: '/catalog?search=Argan' },
          { label: 'Skala Maionese Capilar', to: '/catalog?search=Maionese' },
          { label: 'Skala Amido de Milho', to: '/catalog?search=Amido' },
        ],
      },
      {
        heading: 'Curls, Straight & Repair',
        to: '/catalog?search=Skala',
        items: [
          { label: 'Cachos Hair Jelly (1kg)', to: '/catalog?search=Cachos' },
          { label: 'Mais Cachinhos (Kids & Curls)', to: '/catalog?search=Cachinhos' },
          { label: 'Mais Crespos & Crespinhos', to: '/catalog?search=Crespos' },
          { label: 'Mais Lisos (Straight & Wavy)', to: '/catalog?search=Lisos' },
          { label: 'Potão Desmaiado Anti-Frizz', to: '/catalog?search=Desmaiado' },
          { label: 'Frutástica Banana & Mango', to: '/catalog?search=Frut' },
        ],
      },
      {
        heading: 'Scalp & Follicle Serums',
        to: '/catalog?search=Scalp',
        items: [
          { label: 'Deoxyribose Scalp Serum 2%', to: '/catalog?search=Deoxyribose' },
          { label: 'Hair Root & Volume Care', to: '/catalog?search=Scalp' },
        ],
      },
    ],
  },
  {
    id: 'bath-body',
    label: 'BATH & BODY',
    to: '/catalog?search=Body',
    columns: [
      {
        heading: 'Acne Body Treatments',
        to: '/catalog?search=Body',
        items: [
          { label: 'Red Acne Body Wash', to: '/catalog?search=Body%20Wash' },
          { label: 'Red Acne Body Peeling Shot', to: '/catalog?search=Body%20Peeling' },
          { label: 'Kojic Body Gel Cleanser', to: '/catalog?search=Purifying%20Gel' },
          { label: 'Kojic Resurfacing Toner', to: '/catalog?search=Resurfacing' },
        ],
      },
      {
        heading: 'Deodorants & Care',
        to: '/catalog?search=Deodorant',
        items: [
          { label: 'Fresh That Lasts Deodorant', to: '/catalog?search=Deodorant' },
          { label: 'Underarm Brightening Care', to: '/catalog?search=Vanilla' },
        ],
      },
      {
        heading: 'Body & Hair Mists',
        to: '/catalog?search=Fragrance%20Mist',
        items: [
          { label: 'Glow Vanilla Mist', to: '/catalog?search=Glow%20Vanilla' },
          { label: 'Hydrating Body Sprays', to: '/catalog?search=Mist' },
        ],
      },
    ],
  },
  {
    id: 'cosmetics',
    label: 'COSMETICS',
    to: '/catalog?category=Beauty%20Essentials',
    columns: [
      {
        heading: 'Tone-Up & Complexion',
        to: '/catalog?search=Tone%20Up',
        items: [
          { label: 'Pink Tone-Up Sun Cream', to: '/catalog?search=Tone%20Up' },
          { label: 'BB Calming Serums', to: '/catalog?search=BB%20Calming' },
          { label: 'Glass Skin Prep Glow', to: '/catalog?search=Glutathiosome' },
        ],
      },
      {
        heading: 'Eye & Brow Care',
        to: '/catalog?search=Eye',
        items: [
          { label: 'Under-Eye Hydrogel Patches', to: '/catalog?search=Eye%20Patch' },
          { label: 'Brightening Eye Creams', to: '/catalog?search=Eye%20Cream' },
        ],
      },
      {
        heading: 'Glass Skin Prep',
        to: '/catalog?category=Skincare',
        items: [
          { label: 'Essence Primers & Milks', to: '/catalog?search=Milky' },
          { label: 'Dewy Setting Mists', to: '/catalog?search=Capsule%20Mist' },
          { label: 'Smooth Canvas Pads', to: '/catalog?search=Pad' },
        ],
      },
      {
        heading: 'Lip & Overnight Care',
        to: '/catalog?search=Overnight',
        items: [
          { label: 'Overnight Jelly Treatments', to: '/catalog?search=Jelly%20Cream' },
          { label: 'Collagen Barrier Wraps', to: '/catalog?search=Wrapping' },
        ],
      },
    ],
  },
  {
    id: 'fragrance',
    label: 'FRAGRANCE',
    to: '/catalog?search=Fragrance',
    columns: [
      {
        heading: 'Hair & Body Mists',
        to: '/catalog?search=Fragrance%20Mist',
        items: [
          { label: 'Glow Vanilla & Pistachio Mist', to: '/catalog?search=Glow%20Vanilla' },
          { label: 'Fresh Lasting Body Scent', to: '/catalog?search=Deodorant' },
        ],
      },
      {
        heading: 'Facial Aroma Mists',
        to: '/catalog?search=Mist',
        items: [
          { label: 'PDRN Rose Serum Mist', to: '/catalog?search=Serum%20Mist' },
          { label: 'Hyaluronic Capsule Mist', to: '/catalog?search=Capsule%20Mist' },
        ],
      },
    ],
  },
  {
    id: 'machines',
    label: 'MACHINES',
    to: '/catalog?search=Booster%20Pro',
    columns: [
      {
        heading: 'Medicube AGE-R Devices',
        to: '/catalog?search=AGE-R',
        items: [
          { label: 'AGE-R Booster Pro X2 (White)', to: '/catalog?search=Booster%20Pro%20X2' },
          { label: 'AGE-R Booster Pro (Black)', to: '/catalog?search=Booster%20Pro%20%E2%80%93%20Black' },
          { label: 'AGE-R Booster Pro (Pink)', to: '/catalog?search=Booster%20Pro%20%E2%80%93%20Pink' },
          { label: 'AGE-R Booster Pro (White)', to: '/catalog?search=Booster%20Pro%20%E2%80%93%20White' },
          { label: 'AGE-R Booster Pro Mini Plus', to: '/catalog?search=Mini%20Plus' },
        ],
      },
      {
        heading: 'Device Technologies',
        to: '/catalog?search=Booster%20Pro',
        items: [
          { label: 'LED & Microcurrent Care', to: '/catalog?search=Booster%20Pro' },
          { label: 'Pore & Air Shot Modes', to: '/catalog?search=AGE-R' },
          { label: 'Serum Absorption Boosters', to: '/catalog?category=Serums' },
        ],
      },
    ],
  },
  {
    id: 'tools-accessories',
    label: 'TOOLS & ACCESSORIES',
    to: '/catalog?search=Gua%20Sha',
    columns: [
      {
        heading: 'Massage & Sculpting Tools',
        to: '/catalog?search=Gua%20Sha',
        items: [
          { label: 'Collagen Retinol Gua Sha Cream', to: '/catalog?search=Gua%20Sha' },
          { label: 'PDRN Neck Gua Sha Applicator', to: '/catalog?search=Neck' },
        ],
      },
      {
        heading: 'Daily Pads & Routines',
        to: '/catalog?search=Pads',
        items: [
          { label: 'Pre-Soaked Dual Cotton Pads', to: '/catalog?search=Pad' },
          { label: 'Exfoliating Toning Pads', to: '/catalog?search=Zero%20Pore' },
          { label: 'Complete Skincare Rituals', to: '/rituals' },
        ],
      },
    ],
  },
];
