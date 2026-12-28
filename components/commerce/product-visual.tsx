import {
  Backpack,
  BookOpen,
  BottleWine,
  Clock3,
  Coffee,
  Headphones,
  LampDesk,
  Laptop,
  Layers3,
  MonitorUp,
  PackageOpen,
  Speaker,
  WalletCards,
} from 'lucide-react';

import type { Product } from '@/lib/commerce/types';

const productIcons = {
  'aster-task-lamp': LampDesk,
  'orbit-anc-headphones': Headphones,
  'foldaway-market-tote': Backpack,
  'elm-cable-dock': WalletCards,
  'woven-desk-mat': Layers3,
  'sora-portable-speaker': Speaker,
  'nomad-tech-pouch': PackageOpen,
  'moss-monitor-riser': MonitorUp,
  'hearth-linen-throw': Layers3,
  'pocket-field-notes': BookOpen,
  'juniper-desk-organiser': WalletCards,
  'koto-laptop-stand': Laptop,
  'daybreak-pour-over-kit': Coffee,
  'tide-insulated-bottle': BottleWine,
  'quiet-hours-clock': Clock3,
} as const;

const paletteByColor: Record<string, string> = {
  eucalyptus: 'from-[#d5ece4] via-[#bddbd0] to-[#89b7a7]',
  sand: 'from-[#eee5d7] via-[#d9c7aa] to-[#ba9362]',
  slate: 'from-[#dce5ed] via-[#bacbd9] to-[#829db3]',
  walnut: 'from-[#eadcc9] via-[#caa57e] to-[#896242]',
  oat: 'from-[#f1eadc] via-[#d9cbb3] to-[#b39d79]',
  pine: 'from-[#d0e4dc] via-[#9fc5b6] to-[#4e806d]',
  forest: 'from-[#d5e3d7] via-[#9bb9a2] to-[#456c50]',
  oak: 'from-[#eee4cf] via-[#d0b98e] to-[#9b784d]',
  clay: 'from-[#f0ded4] via-[#d5ad9c] to-[#a66e59]',
  paper: 'from-[#f4efe1] via-[#ddd2b9] to-[#bca77a]',
  juniper: 'from-[#d4e2dc] via-[#9eb8ad] to-[#526e63]',
  graphite: 'from-[#dfe3e2] via-[#aeb9b6] to-[#687673]',
  cream: 'from-[#f6eee0] via-[#e0cfb2] to-[#c19b6b]',
  'sea-glass': 'from-[#d8ece8] via-[#aad0c8] to-[#6da398]',
  birch: 'from-[#efe8da] via-[#d6c8ac] to-[#a98f69]',
};

export function ProductVisual({
  product,
  className = '',
}: {
  product: Omit<Product, 'featuredRank'>;
  className?: string;
}) {
  const Icon = productIcons[product.slug as keyof typeof productIcons] ?? PackageOpen;
  const palette = paletteByColor[product.color] ?? paletteByColor.eucalyptus;

  return (
    <div
      className={`relative grid overflow-hidden bg-gradient-to-br ${palette} ${className}`}
      aria-hidden="true"
    >
      <div className="absolute -right-8 -top-10 size-36 rounded-full border border-white/55" />
      <div className="absolute bottom-4 left-5 h-px w-2/3 bg-white/55" />
      <div className="absolute bottom-5 right-5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#173b36]/45">
        {product.color}
      </div>
      <Icon className="m-auto size-24 stroke-[1.05] text-[#173b36]/75 drop-shadow-sm" />
    </div>
  );
}
