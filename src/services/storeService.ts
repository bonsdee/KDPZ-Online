import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  setDoc, 
  updateDoc, 
  addDoc, 
  deleteDoc,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { getDb, getAuthInstance } from '../lib/firebase';
import { Auction, Bid, Product } from '../types';
import { INITIAL_PRODUCTS } from '../constants';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const auth = getAuthInstance();
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const productService = {
  async getAll() {
    const db = getDb();
    let productDocs: any[] = [];
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'products'));
        productDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        productDocs = [];
      }
    }
    if (productDocs.length === 0) {
      productDocs = INITIAL_PRODUCTS;
    }
    return productDocs.map(p => {
      const localStock = localStorage.getItem(`demo-product-stock-${p.id || p.name}`);
      if (localStock !== null) {
        return { ...p, stock: Number(localStock) };
      }
      return p;
    });
  },

  async create(product: Omit<Product, 'id'>) {
    const db = getDb();
    if (!db) return;
    try {
      const ref = collection(db, 'products');
      const docRef = await addDoc(ref, product);
      return docRef.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'products');
    }
  },

  async delete(productId: string) {
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `products/${productId}`);
    }
  },

  async updateStock(productId: string, newStock: number) {
    const db = getDb();
    if (!db) return;
    try {
      await updateDoc(doc(db, 'products', productId), { stock: newStock });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `products/${productId}`);
    }
  }
};

export const wishlistService = {
  async get(userId: string) {
    if (userId === 'demo-trainer') {
      const stored = localStorage.getItem('demo-wishlist');
      return stored ? JSON.parse(stored) : [];
    }
    const db = getDb();
    if (!db) return [];
    try {
      const d = await getDoc(doc(db, 'wishlists', userId));
      return d.exists() ? d.data().productIds : [];
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `wishlists/${userId}`);
    }
  },

  async toggle(userId: string, productId: string) {
    if (userId === 'demo-trainer') {
      const current = await this.get(userId);
      const updated = current.includes(productId) 
        ? current.filter((id: string) => id !== productId)
        : [...current, productId];
      localStorage.setItem('demo-wishlist', JSON.stringify(updated));
      return;
    }
    const db = getDb();
    if (!db || !userId) return;
    try {
      const current = await this.get(userId);
      const updated = current.includes(productId) 
        ? current.filter((id: string) => id !== productId)
        : [...current, productId];
      
      await setDoc(doc(db, 'wishlists', userId), { productIds: updated }, { merge: true });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `wishlists/${userId}`);
    }
  }
};

export const orderService = {
  async create(userId: string, items: any[], total: number) {
    const userProfile = await userService.getProfile(userId);
    if (userProfile?.role === 'admin') {
      throw new Error("Admins are restricted from making purchases.");
    }
    if (userId === 'demo-trainer') {
      const orderData = {
        id: 'demo-order-' + Date.now(),
        userId,
        items,
        totalAmount: total,
        status: 'completed',
        createdAt: Date.now()
      };
      const current = await this.getHistory(userId);
      localStorage.setItem('demo-orders', JSON.stringify([orderData, ...current]));
      
      for (const item of items) {
        const localStockKey = `demo-product-stock-${item.productId}`;
        const currentStock = Number(localStorage.getItem(localStockKey) || 999);
        localStorage.setItem(localStockKey, String(Math.max(0, currentStock - item.quantity)));
      }
      return orderData.id;
    }
    const db = getDb();
    if (!db || !userId) return;
    try {
      const orderData = {
        userId,
        items,
        totalAmount: total,
        status: 'completed',
        createdAt: serverTimestamp()
      };
      const res = await addDoc(collection(db, 'orders'), orderData);
      
      // Update inventory automatically
      for (const item of items) {
        const prodRef = doc(db, 'products', item.productId);
        const prodDoc = await getDoc(prodRef);
        if (prodDoc.exists()) {
          const currentStock = prodDoc.data().stock;
          await updateDoc(prodRef, { stock: Math.max(0, currentStock - item.quantity) });
        }
      }
      return res.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'orders');
    }
  },

  async getHistory(userId: string) {
    if (userId === 'demo-trainer') {
      const stored = localStorage.getItem('demo-orders');
      return stored ? JSON.parse(stored) : [];
    }
    const db = getDb();
    if (!db || !userId) return [];
    try {
      const q = query(collection(db, 'orders'), where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'orders');
    }
  }
};

export const highlightService = {
  async getAll() {
    const db = getDb();
    if (!db) return [];
    try {
      const q = query(collection(db, 'highlights'));
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'highlights');
    }
  },

  async create(data: Omit<any, 'id' | 'createdAt'>) {
    const db = getDb();
    if (!db) return;
    try {
      const res = await addDoc(collection(db, 'highlights'), {
        ...data,
        createdAt: serverTimestamp()
      });
      return res.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'highlights');
    }
  }
};

export const newsService = {
  async getAll() {
    const db = getDb();
    if (!db) return [];
    try {
      const q = query(collection(db, 'news'), where('date', '!=', 0)); // Simplified query
      const snap = await getDocs(q);
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'news');
    }
  },

  async create(data: { title: string, content: string, imageUrl?: string }) {
    const db = getDb();
    if (!db) return;
    try {
      const res = await addDoc(collection(db, 'news'), {
        ...data,
        date: Date.now()
      });
      return res.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'news');
    }
  },

  async delete(newsId: string) {
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'news', newsId));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `news/${newsId}`);
    }
  }
};

export const userService = {
  async checkIsAdminEmail(email: string): Promise<boolean> {
    if (!email) return false;
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === 'jibonsayness@gmail.com') return true;
    const db = getDb();
    if (!db) return false;
    try {
      const d = await getDoc(doc(db, 'admin_emails', cleanEmail));
      return d.exists();
    } catch (e) {
      console.warn("Gracefully handled admin_emails lookup failure:", e);
      return false;
    }
  },

  async getProfile(userId: string) {
    if (userId === 'demo-trainer') {
      const stored = localStorage.getItem('demo-profile');
      if (stored) return JSON.parse(stored);
      const initial = {
        id: 'demo-trainer',
        email: 'demo-trainer@poke-collector.com',
        name: 'Champion Trainer',
        role: 'customer',
        kdpezoBalance: 2000
      };
      localStorage.setItem('demo-profile', JSON.stringify(initial));
      return initial;
    }
    const db = getDb();
    if (!db) return null;
    try {
      const d = await getDoc(doc(db, 'users', userId));
      if (d.exists()) {
        const data = d.data();
        const isUserAdmin = await this.checkIsAdminEmail(data.email);
        if (isUserAdmin && data.role !== 'admin') {
          const ref = doc(db, 'users', userId);
          await updateDoc(ref, { role: 'admin' });
          data.role = 'admin';
        } else if (!isUserAdmin && data.role === 'admin' && data.email !== 'jibonsayness@gmail.com') {
          const ref = doc(db, 'users', userId);
          await updateDoc(ref, { role: 'customer' });
          data.role = 'customer';
        }
        return data;
      }
      return null;
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `users/${userId}`);
    }
  },

  async syncProfile(user: any) {
    if (user.uid === 'demo-trainer') {
      return;
    }
    const db = getDb();
    if (!db || !user) return;
    try {
      const ref = doc(db, 'users', user.uid);
      const d = await getDoc(ref);
      const isUserAdmin = await this.checkIsAdminEmail(user.email);
      if (!d.exists()) {
        await setDoc(ref, {
          id: user.uid,
          email: user.email,
          name: user.displayName || user.email?.split('@')[0] || 'Trainer',
          role: isUserAdmin ? 'admin' : 'customer',
          kdpezoBalance: 2000 // Give them 2000 KDPEZO coins initial gift!
        });
      } else {
        const currentData = d.data();
        const updates: any = {};
        if (currentData.kdpezoBalance === undefined) {
          updates.kdpezoBalance = 2000;
        }
        if (isUserAdmin && currentData.role !== 'admin') {
          updates.role = 'admin';
        } else if (!isUserAdmin && currentData.role === 'admin' && user.email !== 'jibonsayness@gmail.com') {
          updates.role = 'customer';
        }
        if (Object.keys(updates).length > 0) {
          await updateDoc(ref, updates);
        }
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`);
    }
  },

  async updateBalance(userId: string, change: number) {
    if (userId === 'demo-trainer') {
      const profile = await this.getProfile(userId);
      if (profile) {
        profile.kdpezoBalance = Math.max(0, (profile.kdpezoBalance || 2000) + change);
        localStorage.setItem('demo-profile', JSON.stringify(profile));
        return profile.kdpezoBalance;
      }
      return 2000;
    }
    const db = getDb();
    if (!db) return;
    try {
      const ref = doc(db, 'users', userId);
      const d = await getDoc(ref);
      if (d.exists()) {
        const currentBalance = d.data().kdpezoBalance || 0;
        const nextBalance = Math.max(0, currentBalance + change);
        await updateDoc(ref, { kdpezoBalance: nextBalance });
        return nextBalance;
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${userId}`);
    }
  }
};

export const auctionService = {
  async getAll() {
    const db = getDb();
    let auctionsList: any[] = [];
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'auctions'));
        auctionsList = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        auctionsList = [];
      }
    }
    return auctionsList.map(auc => {
      const overrideStr = localStorage.getItem(`demo-auction-override-${auc.id}`);
      if (overrideStr) {
        return { ...auc, ...JSON.parse(overrideStr) };
      }
      return auc;
    });
  },

  async create(data: { cardName: string; imageUrl: string; set?: string; rarity?: string; startingBid: number; endsAt: number }) {
    const db = getDb();
    if (!db) return;
    try {
      const res = await addDoc(collection(db, 'auctions'), {
        ...data,
        currentBid: data.startingBid,
        createdAt: Date.now(),
        status: 'active'
      });
      return res.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'auctions');
    }
  },

  async placeBid(auctionId: string, bidData: { amount: number; userId: string; userName: string }) {
    const userProfile = await userService.getProfile(bidData.userId);
    if (userProfile?.role === 'admin') {
      throw new Error("Admins are restricted from bidding on auctions.");
    }
    if (bidData.userId === 'demo-trainer') {
      const localBidsKey = `demo-bids-${auctionId}`;
      const storedBids = JSON.parse(localStorage.getItem(localBidsKey) || '[]');
      const newBid = {
        id: 'demo-bid-' + Date.now(),
        auctionId,
        userId: bidData.userId,
        userName: bidData.userName,
        amount: bidData.amount,
        createdAt: Date.now()
      };
      localStorage.setItem(localBidsKey, JSON.stringify([newBid, ...storedBids]));

      const localAuctionOverKey = `demo-auction-override-${auctionId}`;
      localStorage.setItem(localAuctionOverKey, JSON.stringify({
        currentBid: bidData.amount,
        highestBidderId: bidData.userId,
        highestBidderName: bidData.userName
      }));
      return;
    }
    const db = getDb();
    if (!db) return;
    try {
      // 1. Create bid log entry
      await addDoc(collection(db, 'bids'), {
        auctionId,
        userId: bidData.userId,
        userName: bidData.userName,
        amount: bidData.amount,
        createdAt: Date.now()
      });

      // 2. Update auction record
      const aucRef = doc(db, 'auctions', auctionId);
      await updateDoc(aucRef, {
        currentBid: bidData.amount,
        highestBidderId: bidData.userId,
        highestBidderName: bidData.userName
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `auctions/${auctionId}/bids`);
    }
  },

  async getBidsForAuction(auctionId: string) {
    const db = getDb();
    let serverBids: any[] = [];
    if (db) {
      try {
        const q = query(collection(db, 'bids'), where('auctionId', '==', auctionId));
        const snap = await getDocs(q);
        serverBids = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        serverBids = [];
      }
    }
    const localBidsKey = `demo-bids-${auctionId}`;
    const localBids = JSON.parse(localStorage.getItem(localBidsKey) || '[]');
    const combined = [...localBids, ...serverBids];
    return combined.sort((a: any, b: any) => b.amount - a.amount);
  },

  async getBidsForUser(userId: string) {
    if (userId === 'demo-trainer') {
      const allDemoBids: any[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('demo-bids-')) {
          const bids = JSON.parse(localStorage.getItem(key) || '[]');
          allDemoBids.push(...bids);
        }
      }
      return allDemoBids.sort((a: any, b: any) => b.createdAt - a.createdAt);
    }
    const db = getDb();
    if (!db) return [];
    try {
      const q = query(collection(db, 'bids'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const records = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      return records.sort((a: any, b: any) => b.createdAt - a.createdAt);
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, `bids/user/${userId}`);
    }
  },

  async finalizeAuction(auctionId: string, winnerId?: string) {
    if (winnerId === 'demo-trainer') {
      const localAuctionOverKey = `demo-auction-override-${auctionId}`;
      const over = JSON.parse(localStorage.getItem(localAuctionOverKey) || '{}');
      localStorage.setItem(localAuctionOverKey, JSON.stringify({
        ...over,
        status: 'ended',
        claimedBy: winnerId
      }));
      return;
    }
    const db = getDb();
    if (!db) return;
    try {
      await updateDoc(doc(db, 'auctions', auctionId), {
        status: 'ended',
        ...(winnerId ? { claimedBy: winnerId } : {})
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `auctions/${auctionId}`);
    }
  },

  async delete(auctionId: string) {
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'auctions', auctionId));
      localStorage.removeItem(`demo-auction-override-${auctionId}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `auctions/${auctionId}`);
    }
  }
};

export const binderService = {
  async getAll() {
    const db = getDb();
    let cards: any[] = [];
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'binder_cards'));
        cards = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) {
        cards = [];
      }
    }
    return cards.map(c => {
      const localStock = localStorage.getItem(`demo-card-stock-${c.id}`);
      if (localStock !== null) {
        return { ...c, stock: Number(localStock) };
      }
      return c;
    });
  },

  async create(data: {
    cardName: string;
    imageUrl: string;
    price: number;
    rarity: string;
    set: string;
    elementType: string;
    stock: number;
    description: string;
  }) {
    const db = getDb();
    if (!db) return;
    try {
      const res = await addDoc(collection(db, 'binder_cards'), {
        ...data,
        createdAt: Date.now()
      });
      return res.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'binder_cards');
    }
  },

  async update(cardId: string, data: {
    cardName: string;
    imageUrl: string;
    price: number;
    rarity: string;
    set: string;
    elementType: string;
    stock: number;
    description: string;
  }) {
    const db = getDb();
    if (!db) return;
    try {
      await updateDoc(doc(db, 'binder_cards', cardId), data);
      localStorage.setItem(`demo-card-stock-${cardId}`, String(data.stock));
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `binder_cards/${cardId}`);
    }
  },

  async buy(cardId: string, userId: string, quantity: number = 1) {
    const userProfile = await userService.getProfile(userId);
    if (userProfile?.role === 'admin') {
      throw new Error("Admins are restricted from purchasing binder cards.");
    }
    if (userId === 'demo-trainer') {
      const cards = await this.getAll();
      const card = cards.find(c => c.id === cardId);
      if (!card) {
        throw new Error("Card does not exist in binder");
      }
      
      const stock = card.stock ?? 1;
      if (stock < quantity) {
        throw new Error("Insufficient stock available");
      }
      
      const totalCost = (card.price ?? 0) * quantity;
      const userProfile = await userService.getProfile(userId);
      const balance = userProfile?.kdpezoBalance ?? 0;
      if (balance < totalCost) {
        throw new Error("Insufficient KDPEZO balance");
      }
      
      await userService.updateBalance(userId, -totalCost);
      localStorage.setItem(`demo-card-stock-${cardId}`, String(stock - quantity));
      
      await orderService.create(userId, [{
        productId: cardId,
        name: card.cardName,
        priceAtTime: card.price,
        quantity: quantity,
        isBinderItem: true
      }], totalCost);
      
      return true;
    }
    const db = getDb();
    if (!db) return;
    try {
      const cardRef = doc(db, 'binder_cards', cardId);
      const cardSnap = await getDoc(cardRef);
      if (!cardSnap.exists()) {
        throw new Error("Card does not exist in binder");
      }
      const card = cardSnap.data();
      if ((card.stock ?? 1) < quantity) {
        throw new Error("Insufficient stock available");
      }

      const totalCost = (card.price ?? 0) * quantity;
      
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        throw new Error("User does not exist");
      }
      const userBalance = userSnap.data().kdpezoBalance || 0;
      if (userBalance < totalCost) {
        throw new Error("Insufficient KDPEZO balance");
      }

      // Update balances & card stock
      await updateDoc(userRef, { kdpezoBalance: userBalance - totalCost });
      await updateDoc(cardRef, { stock: Math.max(0, (card.stock ?? 1) - quantity) });

      // Create order entry directly
      await addDoc(collection(db, 'orders'), {
        userId,
        items: [{
          productId: cardId,
          name: card.cardName,
          priceAtTime: card.price,
          quantity: quantity,
          isBinderItem: true
        }],
        totalAmount: totalCost,
        status: 'completed',
        createdAt: serverTimestamp()
      });

      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `binder_cards/${cardId}/buy`);
    }
  },

  async delete(cardId: string) {
    const db = getDb();
    if (!db) return;
    try {
      await deleteDoc(doc(db, 'binder_cards', cardId));
      localStorage.removeItem(`demo-card-stock-${cardId}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `binder_cards/${cardId}`);
    }
  }
};

export const wheelService = {
  async getPrizes() {
    const db = getDb();
    if (!db) return [];
    try {
      const snap = await getDocs(collection(db, 'wheel_prizes'));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'wheel_prizes');
    }
  },

  async addPrize(data: {
    name: string;
    imageUrl: string;
    rarity: string;
    weight: number;
    description: string;
  }) {
    const db = getDb();
    if (!db) return;
    try {
      const res = await addDoc(collection(db, 'wheel_prizes'), {
        ...data,
        createdAt: Date.now()
      });
      return res.id;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'wheel_prizes');
    }
  },

  async deletePrize(prizeId: string) {
    // We can delete or manage prize pools easily.
    const db = getDb();
    if (!db) return;
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'wheel_prizes', prizeId));
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `wheel_prizes/${prizeId}`);
    }
  },

  async spinWheel(userId: string, cost: number, wonPrize: { name: string; imageUrl: string; rarity: string; id: string }) {
    const userProfile = await userService.getProfile(userId);
    if (userProfile?.role === 'admin') {
      throw new Error("Admins are restricted from spinning the wheel.");
    }
    if (userId === 'demo-trainer') {
      const userProfile = await userService.getProfile(userId);
      const balance = userProfile?.kdpezoBalance ?? 0;
      if (balance < cost) {
        throw new Error("Insufficient KDPEZO coin balance to spin the wheel");
      }

      await userService.updateBalance(userId, -cost);

      await orderService.create(userId, [{
        productId: wonPrize.id,
        name: `[Wheel Prize] ${wonPrize.name}`,
        priceAtTime: 0,
        quantity: 1,
        isRaffleWin: true,
        rarity: wonPrize.rarity
      }], cost);

      return true;
    }
    const db = getDb();
    if (!db) return;
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        throw new Error("User profile not found");
      }
      const userBalance = userSnap.data().kdpezoBalance || 0;
      if (userBalance < cost) {
        throw new Error("Insufficient KDPEZO coin balance to spin the wheel");
      }

      // Deduct balance
      await updateDoc(userRef, {
        kdpezoBalance: userBalance - cost
      });

      // Record victory in the user's orders / history
      await addDoc(collection(db, 'orders'), {
        userId,
        items: [{
          productId: wonPrize.id,
          name: `[Wheel Prize] ${wonPrize.name}`,
          priceAtTime: 0,
          quantity: 1,
          isRaffleWin: true,
          rarity: wonPrize.rarity
        }],
        totalAmount: cost,
        status: 'completed',
        createdAt: serverTimestamp()
      });

      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${userId}/spin`);
    }
  }
};

export const adminEmailService = {
  async getAll(): Promise<string[]> {
    const db = getDb();
    if (!db) return [];
    try {
      const q = query(collection(db, 'admin_emails'), orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.id);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, 'admin_emails');
      return [];
    }
  },

  async add(email: string, addedBy: string): Promise<void> {
    const db = getDb();
    if (!db) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) throw new Error("Email cannot be empty");
    try {
      const docRef = doc(db, 'admin_emails', cleanEmail);
      await setDoc(docRef, {
        email: cleanEmail,
        addedBy,
        createdAt: Date.now()
      });
      
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', cleanEmail));
      const querySnap = await getDocs(q);
      for (const d of querySnap.docs) {
        await updateDoc(doc(db, 'users', d.id), { role: 'admin' });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `admin_emails/${cleanEmail}`);
    }
  },

  async remove(email: string): Promise<void> {
    const db = getDb();
    if (!db) return;
    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail === 'jibonsayness@gmail.com') {
      throw new Error("The primary seed admin cannot be removed.");
    }
    try {
      await deleteDoc(doc(db, 'admin_emails', cleanEmail));
      
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('email', '==', cleanEmail));
      const querySnap = await getDocs(q);
      for (const d of querySnap.docs) {
        await updateDoc(doc(db, 'users', d.id), { role: 'customer' });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `admin_emails/${cleanEmail}`);
    }
  }
};

