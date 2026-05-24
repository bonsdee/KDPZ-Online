export type ProductType = 'pack' | 'box' | 'single';

export interface Product {
  id: string;
  name: string;
  type: ProductType;
  set: string;
  rarity: string;
  price: number;
  imageUrl: string;
  stock: number;
  description: string;
}

export interface Wishlist {
  userId: string;
  productIds: string[];
}

export interface OrderItem {
  productId: string;
  quantity: number;
  priceAtTime: number;
  name: string;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: number;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'customer';
  kdpezoBalance?: number;
}

export interface Highlight {
  id: string;
  userName: string;
  cardName: string;
  imageUrl?: string;
  type: 'pull' | 'purchase';
  createdAt: number;
}

export interface NewsItem {
  id: string;
  title: string;
  content: string;
  date: number;
  imageUrl?: string;
}

export interface Auction {
  id: string;
  cardName: string;
  imageUrl: string;
  set?: string;
  rarity?: string;
  startingBid: number;
  currentBid: number;
  highestBidderId?: string;
  highestBidderName?: string;
  endsAt: number; // timestamp MS
  createdAt: number;
  status: 'active' | 'ended';
  claimedBy?: string; // userId who claimed it if ended and won
}

export interface Bid {
  id: string;
  auctionId: string;
  userId: string;
  userName: string;
  amount: number;
  createdAt: number;
}
