import {
  Baby01Icon,
  Book01Icon,
  Camera01Icon,
  Car01Icon,
  ChefHatIcon,
  Coffee01Icon,
  Dumbbell01Icon,
  GameController01Icon,
  GiftIcon,
  HeadphonesIcon,
  Home01Icon,
  KitchenUtensilsIcon,
  LaptopIcon,
  MedicineBottle01Icon,
  PaintBrush01Icon,
  PawPrintIcon,
  Plant01Icon,
  Shirt01Icon,
  ShoppingBag01Icon,
  SmartPhone01Icon,
  Sofa01Icon,
  SparklesIcon,
  SunglassesIcon,
  ToolsIcon,
  Tv01Icon,
  Watch01Icon,
} from '@hugeicons/core-free-icons'

/** Ikon yang bisa dipilih admin untuk kategori. Key disimpan di database. */
export const CATEGORY_ICONS = {
  'shopping-bag': { label: 'Belanja', icon: ShoppingBag01Icon },
  kitchen: { label: 'Dapur', icon: KitchenUtensilsIcon },
  chef: { label: 'Masak', icon: ChefHatIcon },
  coffee: { label: 'Kopi', icon: Coffee01Icon },
  home: { label: 'Rumah', icon: Home01Icon },
  sofa: { label: 'Furnitur', icon: Sofa01Icon },
  plant: { label: 'Tanaman', icon: Plant01Icon },
  fashion: { label: 'Fashion', icon: Shirt01Icon },
  watch: { label: 'Jam', icon: Watch01Icon },
  sunglasses: { label: 'Aksesori', icon: SunglassesIcon },
  beauty: { label: 'Kecantikan', icon: SparklesIcon },
  health: { label: 'Kesehatan', icon: MedicineBottle01Icon },
  phone: { label: 'Ponsel', icon: SmartPhone01Icon },
  laptop: { label: 'Laptop', icon: LaptopIcon },
  audio: { label: 'Audio', icon: HeadphonesIcon },
  tv: { label: 'Elektronik', icon: Tv01Icon },
  camera: { label: 'Kamera', icon: Camera01Icon },
  game: { label: 'Game', icon: GameController01Icon },
  book: { label: 'Buku', icon: Book01Icon },
  art: { label: 'Hobi', icon: PaintBrush01Icon },
  sport: { label: 'Olahraga', icon: Dumbbell01Icon },
  car: { label: 'Otomotif', icon: Car01Icon },
  tools: { label: 'Perkakas', icon: ToolsIcon },
  baby: { label: 'Bayi', icon: Baby01Icon },
  pet: { label: 'Hewan', icon: PawPrintIcon },
  gift: { label: 'Hadiah', icon: GiftIcon },
} as const

export type CategoryIconKey = keyof typeof CATEGORY_ICONS

export const isCategoryIcon = (key: unknown): key is CategoryIconKey =>
  typeof key === 'string' && Object.hasOwn(CATEGORY_ICONS, key)

/** Ikon bawaan kalau kategori belum punya pilihan. */
export const DEFAULT_CATEGORY_ICON = CATEGORY_ICONS['shopping-bag'].icon

export const iconFor = (key: string | null) =>
  isCategoryIcon(key) ? CATEGORY_ICONS[key].icon : DEFAULT_CATEGORY_ICON
