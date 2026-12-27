import type { HatKind, PassHatKind, StarterHatKind } from '../lib/supabase';

export interface HatCatalogItem {
  id: HatKind;
  label: string;
  unlockTier: number; // 0 = Starter hat (always unlocked), 1..25 = Achievement Pass tier
  iconUrl: string | null;
  idleLabel?: string;
  idleEmote?: string;
  idleAnimClass?: string;
  idleFrameMs?: number;
}

export const HAT_CATALOG: HatCatalogItem[] = [
  // 5 Starter Pack Hats (Always Unlocked)
  {
    id: 'cap',
    label: 'Cap',
    unlockTier: 0,
    iconUrl: '/sprites/icons/hat_cap.png?v=3',
  },
  {
    id: 'party',
    label: 'Party',
    unlockTier: 0,
    iconUrl: '/sprites/icons/hat_party.png?v=3',
  },
  {
    id: 'wizard',
    label: 'Wizard',
    unlockTier: 0,
    iconUrl: '/sprites/icons/hat_wizard.png?v=3',
  },
  {
    id: 'crown',
    label: 'Crown',
    unlockTier: 0,
    iconUrl: '/sprites/icons/hat_crown.png?v=3',
  },
  {
    id: 'none',
    label: 'Bare',
    unlockTier: 0,
    iconUrl: null,
  },

  // 8 Achievement Pass Special Hats (Each with its own Special Idle Animation!)
  {
    id: 'sprout',
    label: 'Sprout',
    unlockTier: 2,
    iconUrl: '/sprites/icons/hat_sprout.png?v=3',
    idleLabel: 'Leaf Bounce',
    idleEmote: '🌱',
    idleAnimClass: 'hat-idle-sprout',
    idleFrameMs: 360,
  },
  {
    id: 'headphones',
    label: 'Lo-Fi',
    unlockTier: 5,
    iconUrl: '/sprites/icons/hat_headphones.png?v=3',
    idleLabel: 'Beat Groove',
    idleEmote: '♪',
    idleAnimClass: 'hat-idle-headphones',
    idleFrameMs: 310,
  },
  {
    id: 'propeller',
    label: 'Propeller',
    unlockTier: 8,
    iconUrl: '/sprites/icons/hat_propeller.png?v=3',
    idleLabel: 'Rotor Hover',
    idleEmote: '✦',
    idleAnimClass: 'hat-idle-propeller',
    idleFrameMs: 170,
  },
  {
    id: 'viking',
    label: 'Viking',
    unlockTier: 11,
    iconUrl: '/sprites/icons/hat_viking.png?v=3',
    idleLabel: 'Battle Stomp',
    idleEmote: '⚡',
    idleAnimClass: 'hat-idle-viking',
    idleFrameMs: 340,
  },
  {
    id: 'cowboy',
    label: 'Sheriff',
    unlockTier: 14,
    iconUrl: '/sprites/icons/hat_cowboy.png?v=3',
    idleLabel: 'Western Tip',
    idleEmote: '★',
    idleAnimClass: 'hat-idle-cowboy',
    idleFrameMs: 440,
  },
  {
    id: 'cyber',
    label: 'Cyber',
    unlockTier: 17,
    iconUrl: '/sprites/icons/hat_cyber.png?v=3',
    idleLabel: 'Neon Scan',
    idleEmote: '◈',
    idleAnimClass: 'hat-idle-cyber',
    idleFrameMs: 260,
  },
  {
    id: 'astro',
    label: 'Astro',
    unlockTier: 20,
    iconUrl: '/sprites/icons/hat_astro.png?v=3',
    idleLabel: 'Moon Float',
    idleEmote: '🪐',
    idleAnimClass: 'hat-idle-astro',
    idleFrameMs: 520,
  },
  {
    id: 'halo',
    label: 'Halo',
    unlockTier: 23,
    iconUrl: '/sprites/icons/hat_halo.png?v=3',
    idleLabel: 'Celestial Lift',
    idleEmote: '✧',
    idleAnimClass: 'hat-idle-halo',
    idleFrameMs: 420,
  },
];

export const HAT_META_MAP: Record<HatKind, HatCatalogItem> = HAT_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<HatKind, HatCatalogItem>
);

export function isStarterHat(hat: string): hat is StarterHatKind {
  return (
    hat === 'none' ||
    hat === 'cap' ||
    hat === 'party' ||
    hat === 'wizard' ||
    hat === 'crown'
  );
}

export function isPassSpecialHat(hat: string): hat is PassHatKind {
  return hat in HAT_META_MAP && !isStarterHat(hat);
}

export interface PassTierDefinition {
  tier: number; // 1 .. 25
  kind: 'coins' | 'hat' | 'present';
  title: string;
  subtitle: string;
  iconUrl: string;
  coins?: number;
  hat?: PassHatKind;
  cardTone: 'blue' | 'gold' | 'pink' | 'finale';
}

export const PASS_TIERS: PassTierDefinition[] = [
  {
    tier: 1,
    kind: 'coins',
    title: '250 Coins',
    subtitle: 'First Step Stash',
    iconUrl: '/sprites/icons/coin_stack.png?v=3',
    coins: 250,
    cardTone: 'blue',
  },
  {
    tier: 2,
    kind: 'hat',
    title: 'Lucky Sprout',
    subtitle: 'Special Idle: Leaf Bounce',
    iconUrl: '/sprites/icons/hat_sprout.png?v=3',
    hat: 'sprout',
    cardTone: 'pink',
  },
  {
    tier: 3,
    kind: 'coins',
    title: '300 Coins',
    subtitle: 'Coder Coin Stack',
    iconUrl: '/sprites/icons/coin_stack.png?v=3',
    coins: 300,
    cardTone: 'blue',
  },
  {
    tier: 4,
    kind: 'coins',
    title: '350 Coins',
    subtitle: 'Syntax Coin Drop',
    iconUrl: '/sprites/icons/coin_stack.png?v=3',
    coins: 350,
    cardTone: 'blue',
  },
  {
    tier: 5,
    kind: 'hat',
    title: 'Lo-Fi Headphones',
    subtitle: 'Special Idle: Beat Groove',
    iconUrl: '/sprites/icons/hat_headphones.png?v=3',
    hat: 'headphones',
    cardTone: 'pink',
  },
  {
    tier: 6,
    kind: 'coins',
    title: '400 Coins',
    subtitle: 'Loop Streak Bonus',
    iconUrl: '/sprites/icons/coin_stack.png?v=3',
    coins: 400,
    cardTone: 'blue',
  },
  {
    tier: 7,
    kind: 'coins',
    title: '450 Coins',
    subtitle: 'Debug Coin Stack',
    iconUrl: '/sprites/icons/coin_stack.png?v=3',
    coins: 450,
    cardTone: 'blue',
  },
  {
    tier: 8,
    kind: 'hat',
    title: 'Propeller Beanie',
    subtitle: 'Special Idle: Rotor Hover',
    iconUrl: '/sprites/icons/hat_propeller.png?v=3',
    hat: 'propeller',
    cardTone: 'pink',
  },
  {
    tier: 9,
    kind: 'coins',
    title: '500 Coins',
    subtitle: 'Halfway Coin Pouch',
    iconUrl: '/sprites/icons/coin_stack.png?v=3',
    coins: 500,
    cardTone: 'blue',
  },
  {
    tier: 10,
    kind: 'coins',
    title: '550 Coins',
    subtitle: 'Cobalt Chest I',
    iconUrl: '/sprites/icons/chest_cobalt.png?v=3',
    coins: 550,
    cardTone: 'blue',
  },
  {
    tier: 11,
    kind: 'hat',
    title: 'Viking Helm',
    subtitle: 'Special Idle: Battle Stomp',
    iconUrl: '/sprites/icons/hat_viking.png?v=3',
    hat: 'viking',
    cardTone: 'pink',
  },
  {
    tier: 12,
    kind: 'coins',
    title: '600 Coins',
    subtitle: 'Cobalt Chest II',
    iconUrl: '/sprites/icons/chest_cobalt.png?v=3',
    coins: 600,
    cardTone: 'blue',
  },
  {
    tier: 13,
    kind: 'coins',
    title: '650 Coins',
    subtitle: 'Cobalt Chest III',
    iconUrl: '/sprites/icons/chest_cobalt.png?v=3',
    coins: 650,
    cardTone: 'blue',
  },
  {
    tier: 14,
    kind: 'hat',
    title: 'Sheriff Stetson',
    subtitle: 'Special Idle: Western Tip',
    iconUrl: '/sprites/icons/hat_cowboy.png?v=3',
    hat: 'cowboy',
    cardTone: 'pink',
  },
  {
    tier: 15,
    kind: 'coins',
    title: '700 Coins',
    subtitle: 'Cobalt Chest IV',
    iconUrl: '/sprites/icons/chest_cobalt.png?v=3',
    coins: 700,
    cardTone: 'blue',
  },
  {
    tier: 16,
    kind: 'coins',
    title: '750 Coins',
    subtitle: 'Cobalt Chest V',
    iconUrl: '/sprites/icons/chest_cobalt.png?v=3',
    coins: 750,
    cardTone: 'blue',
  },
  {
    tier: 17,
    kind: 'hat',
    title: 'Cyber Visor',
    subtitle: 'Special Idle: Neon Scan',
    iconUrl: '/sprites/icons/hat_cyber.png?v=3',
    hat: 'cyber',
    cardTone: 'pink',
  },
  {
    tier: 18,
    kind: 'coins',
    title: '800 Coins',
    subtitle: 'Royal Gold Chest I',
    iconUrl: '/sprites/icons/chest_gold.png?v=3',
    coins: 800,
    cardTone: 'gold',
  },
  {
    tier: 19,
    kind: 'coins',
    title: '850 Coins',
    subtitle: 'Royal Gold Chest II',
    iconUrl: '/sprites/icons/chest_gold.png?v=3',
    coins: 850,
    cardTone: 'gold',
  },
  {
    tier: 20,
    kind: 'hat',
    title: 'Space Helmet',
    subtitle: 'Special Idle: Moon Float',
    iconUrl: '/sprites/icons/hat_astro.png?v=3',
    hat: 'astro',
    cardTone: 'pink',
  },
  {
    tier: 21,
    kind: 'coins',
    title: '900 Coins',
    subtitle: 'Royal Gold Chest III',
    iconUrl: '/sprites/icons/chest_gold.png?v=3',
    coins: 900,
    cardTone: 'gold',
  },
  {
    tier: 22,
    kind: 'coins',
    title: '950 Coins',
    subtitle: 'Royal Gold Chest IV',
    iconUrl: '/sprites/icons/chest_gold.png?v=3',
    coins: 950,
    cardTone: 'gold',
  },
  {
    tier: 23,
    kind: 'hat',
    title: 'Golden Halo',
    subtitle: 'Special Idle: Celestial Lift',
    iconUrl: '/sprites/icons/hat_halo.png?v=3',
    hat: 'halo',
    cardTone: 'gold',
  },
  {
    tier: 24,
    kind: 'coins',
    title: '1,000 Coins',
    subtitle: 'Max Coin Treasury!',
    iconUrl: '/sprites/icons/chest_gold.png?v=3',
    coins: 1000,
    cardTone: 'gold',
  },
  {
    tier: 25,
    kind: 'present',
    title: 'Present from Mr. Revan',
    subtitle: 'Grand Finale Gift + 1,000 Bonus Coins!',
    iconUrl: '/sprites/icons/present_revan.png?v=3',
    coins: 1000,
    cardTone: 'finale',
  },
];
