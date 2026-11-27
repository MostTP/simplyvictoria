export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  description: string;
  colors: string[];
  sizes: string[];
  occasion: string[];
  rating: number;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface Order {
  id: string;
  date: string;
  status: "delivered" | "processing" | "shipped";
  total: number;
  items: number;
}

export const products: Product[] = [
  {
    id: "1",
    name: "The Royal Ascot",
    price: 189,
    image: "https://images.unsplash.com/photo-1584030373081-f37b7bb4fa33?w=600&q=80",
    category: "Hatinators",
    description: "A statement sinamay disc hatinator adorned with hand-curled ostrich feathers and crystal detailing. Perfect for Royal Ascot and formal race days.",
    colors: ["#1a1a1a", "#f5e6d3", "#722f37"],
    sizes: ["S", "M", "L"],
    occasion: ["Race Day", "Formal"],
    rating: 4.9,
  },
  {
    id: "2",
    name: "Gardenia Bloom",
    price: 85,
    image: "https://images.unsplash.com/photo-1596464716127-f2a82984de30?w=600&q=80",
    category: "Fascinators",
    description: "Delicate silk gardenia flowers arranged on a wired sinamay base with birdcage veil netting. An ethereal choice for garden weddings.",
    colors: ["#f5e6d3", "#e8d5e0", "#ffffff"],
    sizes: ["One Size"],
    occasion: ["Wedding", "Garden Party"],
    rating: 4.7,
  },
  {
    id: "3",
    name: "Midnight Pearl",
    price: 120,
    image: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=600&q=80",
    category: "Cocktail",
    description: "A sculptural black sinamay cocktail piece featuring hand-sewn freshwater pearls and dramatic quill accents. For black-tie evenings.",
    colors: ["#0a0a0a", "#1a1a2e"],
    sizes: ["One Size"],
    occasion: ["Cocktail", "Evening"],
    rating: 4.8,
  },
  {
    id: "4",
    name: "Blush Veil",
    price: 145,
    image: "https://images.unsplash.com/photo-1594552072238-b8a33785b261?w=600&q=80",
    category: "Bridal",
    description: "Romantic blush-pink tulle veil fascinator with scattered pearl buds and rose gold wirework. Designed for the modern bride.",
    colors: ["#f5e6d3", "#e8d5e0", "#ffffff"],
    sizes: ["One Size"],
    occasion: ["Bridal", "Wedding"],
    rating: 4.9,
  },
  {
    id: "5",
    name: "Golden Hour",
    price: 95,
    image: "https://images.unsplash.com/photo-1537832816519-689ad163238b?w=600&q=80",
    category: "Fascinators",
    description: "Champagne gold feather spray fascinator on a satin headband. Catches the light beautifully at sunset ceremonies.",
    colors: ["#c9a96e", "#f5e6d3"],
    sizes: ["One Size"],
    occasion: ["Wedding", "Race Day"],
    rating: 4.6,
  },
  {
    id: "6",
    name: "Crimson Tide",
    price: 110,
    image: "https://images.unsplash.com/photo-1582791694770-cbdc9dda338f?w=600&q=80",
    category: "Hatinators",
    description: "Bold crimson red sinamay hatinator with coque feather trim and sculptural bow. For the woman who commands attention.",
    colors: ["#722f37", "#0a0a0a"],
    sizes: ["M", "L"],
    occasion: ["Race Day", "Formal"],
    rating: 4.8,
  },
  {
    id: "7",
    name: "Ivory Elegance",
    price: 165,
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&q=80",
    category: "Bridal",
    description: "Classic ivory sinamay hatinator with hand-rolled brim and subtle crystal scatter. Timeless sophistication for church weddings.",
    colors: ["#ffffff", "#f5e6d3"],
    sizes: ["S", "M", "L"],
    occasion: ["Bridal", "Wedding"],
    rating: 4.9,
  },
  {
    id: "8",
    name: "Peacock Plume",
    price: 210,
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&q=80",
    category: "Statement",
    description: "Dramatic peacock feather spray set on a jewelled brooch base. Our most requested piece for the Grand National and Melbourne Cup.",
    colors: ["#1a2e1a", "#0a0a0a", "#1a1a2e"],
    sizes: ["One Size"],
    occasion: ["Race Day", "Formal"],
    rating: 5.0,
  },
];

export const categories: Category[] = [
  { id: "aso-oke", name: "Aso oke", description: "Traditional woven headwear" },
  { id: "knotted-hairband", name: "Knotted hairband", description: "Sculptural everyday style" },
  { id: "turban", name: "Turban", description: "Wrapped statement pieces" },
  { id: "saego-gele", name: "Saego gele", description: "Traditional occasion wear" },
  { id: "custom-headpieces", name: "Custom headpieces", description: "Victoria headpiece, made to order" },
];

export const productTagNames = ["ASAKE", "ABEKE", "AJOKE", "AGBEKE", "ALAKE", "ABEFE", "AYANFE"];

export const orders: Order[] = [
  { id: "ORD-7842", date: "2026-07-28", status: "delivered", total: 274, items: 2 },
  { id: "ORD-7841", date: "2026-07-15", status: "shipped", total: 189, items: 1 },
  { id: "ORD-7839", date: "2026-06-30", status: "processing", total: 355, items: 3 },
];