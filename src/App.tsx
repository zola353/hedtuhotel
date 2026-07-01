import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getDatabase, ref, onValue, set, update, push, remove 
} from 'firebase/database';
import { 
  User, StoreItem, TableOrder, DebtItem, SalesRecord, 
  WaiterRating, Complaint, CustomerFeedback, Game, HotelLocation 
} from './types';

// Import subcomponents
import Marquee from './components/Marquee';
import Login from './components/Login';
import WaiterDashboard from './components/WaiterDashboard';
import BarmanDashboard from './components/BarmanDashboard';
import CustomerDashboard from './components/CustomerDashboard';
import GameDashboard from './components/GameDashboard';
import OwnerDashboard from './components/OwnerDashboard';

// Lucide icon
import { LogOut } from 'lucide-react';

// ============================================================
// FIREBASE CONFIG & INITIALIZATION
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyCVy5SMEmD0NBx9Y3nPCj7QxFUgljVz3sw",
  authDomain: "hidtu-6b42c.firebaseapp.com",
  databaseURL: "https://hidtu-6b42c-default-rtdb.firebaseio.com",
  projectId: "hidtu-6b42c",
  storageBucket: "hidtu-6b42c.firebasestorage.app",
  messagingSenderId: "895993292175",
  appId: "1:895993292175:web:47bfb88b5a25da58cd17fa",
  measurementId: "G-NQMHM1QPTF"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [store, setStore] = useState<StoreItem[]>([]);
  const [waiterDebts, setWaiterDebts] = useState<Record<string, DebtItem[] | Record<string, DebtItem>>>({});
  const [salesHistory, setSalesHistory] = useState<SalesRecord[]>([]);
  const [waiterRatings, setWaiterRatings] = useState<Record<string, WaiterRating[]>>({});
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [feedbacks, setFeedbacks] = useState<CustomerFeedback[]>([]);
  const [hotelLocation, setHotelLocation] = useState<HotelLocation>({ lat: null, lng: null });
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [marqueeText, setMarqueeText] = useState('እንኳን ደህና መጡ ወደ ሆቴላችን! በምርጥ አገልግሎት እናገኛለን!');
  const [barmanReceivedItems, setBarmanReceivedItems] = useState<Record<string, Record<string, { name: string; qty: number; price: number }>>>({});
  const [games, setGames] = useState<Game[]>([]);
  const [tableOrders, setTableOrders] = useState<Record<string, TableOrder>>({});
  const [loading, setLoading] = useState(true);

  // Parse query params to detect Customer QR mode
  const params = new URLSearchParams(window.location.search);
  const isCustomer = params.get('customer') === '1';
  const tableNum = parseInt(params.get('table') || '1');

  useEffect(() => {
    // ── Bind Realtime Firebase Listeners ──
    const unsubscribes: (() => void)[] = [];

    const bindListener = (path: string, callback: (data: any) => void) => {
      const dbRef = ref(db, path);
      const unsubscribe = onValue(dbRef, (snapshot) => {
        callback(snapshot.val());
      });
      unsubscribes.push(() => unsubscribe());
    };

    bindListener('users', (val) => {
      if (val) setUsers(Object.values(val));
      else setUsers([]);
    });

    bindListener('store', (val) => {
      if (val) setStore(Object.values(val));
      else setStore([]);
    });

    bindListener('waiterDebts', (val) => {
      if (val) setWaiterDebts(val);
      else setWaiterDebts({});
    });

    bindListener('salesHistory', (val) => {
      if (val) setSalesHistory(Object.values(val));
      else setSalesHistory([]);
    });

    bindListener('waiterRatings', (val) => {
      if (val) setWaiterRatings(val);
      else setWaiterRatings({});
    });

    bindListener('complaints', (val) => {
      if (val) {
        // Map key for removal lookup later
        const list = Object.entries(val).map(([key, data]: [string, any]) => ({
          ...data,
          firebaseKey: key,
        }));
        setComplaints(list);
      } else {
        setComplaints([]);
      }
    });

    bindListener('feedbacks', (val) => {
      if (val) setFeedbacks(Object.values(val));
      else setFeedbacks([]);
    });

    bindListener('hotelLocation', (val) => {
      if (val) setHotelLocation(val);
      else setHotelLocation({ lat: null, lng: null });
    });

    bindListener('whatsapp', (val) => {
      if (val) setWhatsappNumber(val);
      else setWhatsappNumber('');
    });

    bindListener('marquee', (val) => {
      if (val) setMarqueeText(val);
      else setMarqueeText('እንኳን ደህና መጡ ወደ ሆቴላችን! በምርጥ አገልግሎት እናገኛለን!');
    });

    bindListener('barmanReceivedItems', (val) => {
      if (val) setBarmanReceivedItems(val);
      else setBarmanReceivedItems({});
    });

    bindListener('games', (val) => {
      if (val) setGames(Object.values(val));
      else setGames([]);
    });

    bindListener('tableOrders', (val) => {
      if (val) setTableOrders(val);
      else setTableOrders({});
    });

    // Check loading complete
    onValue(ref(db, 'users'), () => {
      setLoading(false);
    }, { onlyOnce: true });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, []);

  // ── MUTATION FUNCTIONS ──

  const handleSaveWhatsApp = (num: string) => {
    set(ref(db, 'whatsapp'), num);
  };

  const handleUpdateMarquee = (text: string) => {
    set(ref(db, 'marquee'), text);
  };

  const handleCreateStaff = (name: string, role: User['role']) => {
    const rolePrefix = role.toUpperCase();
    const count = users.filter((u) => u.role === role).length + 1;
    const id = `${rolePrefix}${String(count).padStart(2, '0')}`;
    const newUser: User = { id, name, role, password: '1234' };
    set(ref(db, `users/${id}`), newUser);
    alert(`ሰራተኛ ${name} (${id}) ተመዝግቧል! ፓስዎርድ: 1234`);
  };

  const handleAddItemToStore = (item: StoreItem) => {
    set(ref(db, `store/${item.code}`), item);
  };

  const handleUpdateItemPrice = (code: string, price: number) => {
    update(ref(db, `store/${code}`), { price });
  };

  const handleSaveHotelLocation = (lat: number, lng: number) => {
    set(ref(db, 'hotelLocation'), { lat, lng });
  };

  const handleClearWaiterDebt = (waiterId: string) => {
    set(ref(db, `waiterDebts/${waiterId}`), null);
  };

  const handleDismissComplaint = (key: string) => {
    remove(ref(db, `complaints/${key}`));
  };

  const handleSubmitComplaint = (
    waiterId: string,
    waiterName: string,
    itemCode: string,
    itemName: string,
    qty: number
  ) => {
    const newComplaint = {
      waiterId,
      waiterName,
      itemCode,
      itemName,
      qty,
      date: new Date().toISOString(),
    };
    const newKey = push(ref(db, 'complaints')).key;
    if (newKey) {
      set(ref(db, `complaints/${newKey}`), newComplaint);
    }
  };

  const handleHandoverToBarman = (barmanId: string, itemCode: string, qty: number) => {
    const item = store.find((i) => i.code === itemCode);
    if (!item) return;

    // Deduct from global store
    update(ref(db, `store/${itemCode}`), { stock: Math.max(0, item.stock - qty) });

    // Add to Barman stock
    const currentBarmanStock = barmanReceivedItems[barmanId] || {};
    const existing = currentBarmanStock[itemCode];
    const newQty = (existing?.qty || 0) + qty;

    set(ref(db, `barmanReceivedItems/${barmanId}/${itemCode}`), {
      name: item.name,
      qty: newQty,
      price: item.price,
    });
  };

  const handleClearBarmanDebt = (barmanId: string) => {
    set(ref(db, `barmanReceivedItems/${barmanId}`), null);
  };

  const handleHandoverToWaiter = (
    barmanId: string,
    waiterId: string,
    itemCode: string,
    qty: number
  ) => {
    const bStock = barmanReceivedItems[barmanId] || {};
    const stockItem = bStock[itemCode];
    if (!stockItem || stockItem.qty < qty) return;

    // Deduct from Barman stock
    const newQty = stockItem.qty - qty;
    if (newQty === 0) {
      remove(ref(db, `barmanReceivedItems/${barmanId}/${itemCode}`));
    } else {
      update(ref(db, `barmanReceivedItems/${barmanId}/${itemCode}`), { qty: newQty });
    }

    // Add to Waiter's debt
    const rawDebts = waiterDebts[waiterId] || [];
    const currentDebt: DebtItem[] = Array.isArray(rawDebts)
      ? [...rawDebts]
      : Object.values(rawDebts);

    const existingDebtIndex = currentDebt.findIndex((d) => d.code === itemCode);
    if (existingDebtIndex >= 0) {
      currentDebt[existingDebtIndex].qty += qty;
    } else {
      currentDebt.push({
        code: itemCode,
        name: stockItem.name,
        price: stockItem.price,
        qty,
      });
    }
    set(ref(db, `waiterDebts/${waiterId}`), currentDebt);
  };

  const handleRecordBarmanSale = (barmanId: string, itemCode: string, qty: number) => {
    const bStock = barmanReceivedItems[barmanId] || {};
    const stockItem = bStock[itemCode];
    if (!stockItem || stockItem.qty < qty) return;

    // Deduct from Barman stock
    const newQty = stockItem.qty - qty;
    if (newQty === 0) {
      remove(ref(db, `barmanReceivedItems/${barmanId}/${itemCode}`));
    } else {
      update(ref(db, `barmanReceivedItems/${barmanId}/${itemCode}`), { qty: newQty });
    }

    // Record as immediate sale (bypassing waiter)
    const saleRecord: SalesRecord = {
      id: Date.now().toString(),
      waiterId: 'barman_direct',
      tableId: 'BAR_COUNTER',
      date: new Date().toISOString(),
      total: stockItem.price * qty,
      profit: stockItem.price * qty,
      items: [{ code: itemCode, name: stockItem.name, price: stockItem.price, qty, source: 'waiter' }],
    };
    const newKey = push(ref(db, 'salesHistory')).key;
    if (newKey) {
      set(ref(db, `salesHistory/${newKey}`), saleRecord);
    }
  };

  // Waiter adds order (Requirement 3: Allow waiter to add items if table has no waiter ID, assign waiter)
  const handleAddWaiterOrder = (tableId: number, itemCode: string, qty: number, waiterId: string) => {
    const item = store.find((i) => i.code === itemCode);
    if (!item) return;

    const key = String(tableId);
    const current = tableOrders[key];
    const newItem = { code: item.code, name: item.name, price: item.price, qty, source: 'waiter' as const };

    if (current && current.status === 'open') {
      if (!current.waiterId || current.waiterId === waiterId) {
        // Table has no waiter assigned, or is assigned to this waiter. Let them add items and take ownership!
        const items = [...current.items, newItem];
        update(ref(db, `tableOrders/${key}`), { items, waiterId });
      } else {
        alert('ይህ ጠረጴዛ በሌላ አስተናጋጅ ተይዟል!');
        return;
      }
    } else {
      // Create new table order
      set(ref(db, `tableOrders/${key}`), {
        tableId: key,
        status: 'open',
        waiterId: waiterId,
        items: [newItem],
        createdAt: new Date().toISOString(),
      });
    }

    // Deduct from general stock
    update(ref(db, `store/${itemCode}`), { stock: Math.max(0, item.stock - qty) });
  };

  const handleAddCustomerOrder = (tableId: number, itemCode: string, qty: number, customerName: string) => {
    const item = store.find((i) => i.code === itemCode);
    if (!item) return;

    const key = String(tableId);
    const current = tableOrders[key];
    const newItem = { code: item.code, name: item.name, price: item.price, qty, source: 'customer' as const };

    if (current && current.status === 'open') {
      const items = [...current.items, newItem];
      update(ref(db, `tableOrders/${key}`), { items });
    } else {
      // Create new unassigned table order
      set(ref(db, `tableOrders/${key}`), {
        tableId: key,
        status: 'open',
        waiterId: null,
        items: [newItem],
        createdAt: new Date().toISOString(),
      });
    }

    // Deduct from general stock
    update(ref(db, `store/${itemCode}`), { stock: Math.max(0, item.stock - qty) });
  };

  // Requirement 2 & 4: Barman loads customer order onto a Waiter.
  // 1. Assigns the waiterId to the table order
  // 2. Transcribes all 'customer' source items into that Waiter's hand (Deducts from Barman stock, adds to Waiter's debt)
  const handleAssignWaiterToTable = (tableId: number, waiterId: string) => {
    const key = String(tableId);
    const order = tableOrders[key];
    if (!order) return;

    // 1. Assign waiter to the table order
    update(ref(db, `tableOrders/${key}`), { waiterId });

    // Find the current Barman (we can assume the active barman user who triggers this action)
    const barmanId = user?.id || 'BARMAN01';

    // 2. Loop through all items that came from customer self-ordering, deduct from bar stock, and add to waiter's debt
    order.items.forEach((item) => {
      if (item.source === 'customer') {
        // Handover calculation
        const bStock = barmanReceivedItems[barmanId] || {};
        const stockItem = bStock[item.code];

        // Deduct from Barman stock if available
        if (stockItem) {
          const newQty = Math.max(0, stockItem.qty - item.qty);
          if (newQty === 0) {
            remove(ref(db, `barmanReceivedItems/${barmanId}/${item.code}`));
          } else {
            update(ref(db, `barmanReceivedItems/${barmanId}/${item.code}`), { qty: newQty });
          }
        }

        // Add to waiter's debt
        const rawDebts = waiterDebts[waiterId] || [];
        const currentDebt: DebtItem[] = Array.isArray(rawDebts)
          ? [...rawDebts]
          : Object.values(rawDebts);

        const existingDebtIndex = currentDebt.findIndex((d) => d.code === item.code);
        if (existingDebtIndex >= 0) {
          currentDebt[existingDebtIndex].qty += item.qty;
        } else {
          currentDebt.push({
            code: item.code,
            name: item.name,
            price: item.price,
            qty: item.qty,
          });
        }
        set(ref(db, `waiterDebts/${waiterId}`), currentDebt);
      }
    });
  };

  const handleCloseTable = (tableId: number, saleRecord: SalesRecord) => {
    // Save to sales history
    const newKey = push(ref(db, 'salesHistory')).key;
    if (newKey) {
      set(ref(db, `salesHistory/${newKey}`), saleRecord);
    }

    // Set table order status to closed
    update(ref(db, `tableOrders/${tableId}`), { status: 'closed' });

    // Deduct waiter debt upon checkout
    const order = tableOrders[String(tableId)];
    if (order && order.waiterId && waiterDebts[order.waiterId]) {
      const rawDebts = waiterDebts[order.waiterId];
      const debts: DebtItem[] = Array.isArray(rawDebts) ? [...rawDebts] : Object.values(rawDebts);

      order.items.forEach((item) => {
        const idx = debts.findIndex((d) => d.code === item.code);
        if (idx !== -1) {
          if (debts[idx].qty >= item.qty) {
            debts[idx].qty -= item.qty;
            if (debts[idx].qty === 0) debts.splice(idx, 1);
          }
        }
      });
      set(ref(db, `waiterDebts/${order.waiterId}`), debts);
    }
  };

  const handleSubmitRating = (waiterId: string, rating: number, customerName: string, tableId: number) => {
    const newRating = {
      waiterId,
      rating,
      customerName,
      tableId,
      date: new Date().toISOString(),
    };
    const newKey = push(ref(db, `waiterRatings/${waiterId}`)).key;
    if (newKey) {
      set(ref(db, `waiterRatings/${waiterId}/${newKey}`), newRating);
    }
  };

  const handleSubmitFeedback = (tableId: number, msg: string) => {
    const feedback: CustomerFeedback = {
      tableId,
      message: msg,
      time: new Date().toLocaleString(),
    };
    push(ref(db, 'feedbacks'), feedback);
  };

  const handleStartGame = (customerName: string, location: number) => {
    const id = Date.now();
    const newGame: Game = {
      id,
      customerName,
      location,
      startTime: new Date().toISOString(),
      status: 'active',
    };
    set(ref(db, `games/${id}`), newGame);
  };

  const handleEndGame = (gameId: number) => {
    const game = games.find((g) => g.id === gameId);
    if (!game) return;

    const start = new Date(game.startTime);
    const end = new Date();
    const minutes = Math.max(1, Math.floor((end.getTime() - start.getTime()) / 60000));
    const cost = minutes * 1.70;

    update(ref(db, `games/${gameId}`), {
      endTime: end.toISOString(),
      minutes,
      cost,
      status: 'closed',
    });
  };

  // ── LOADING VIEW ──
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-2xl font-bold text-amber-600 animate-pulse font-display">
            ⏳ እየጫነ...
          </div>
        </div>
      </div>
    );
  }

  // ── CUSTOMER SELF-ORDER MODE ──
  if (isCustomer) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
        <div>
          <Marquee text={marqueeText} />
          <div className="max-w-3xl mx-auto p-4 pb-12">
            <CustomerDashboard
              tableNum={tableNum}
              store={store}
              tableOrders={tableOrders}
              users={users}
              onAddCustomerOrder={handleAddCustomerOrder}
              onSubmitRating={handleSubmitRating}
              onSubmitFeedback={handleSubmitFeedback}
            />
          </div>
        </div>
        <footer className="py-4 text-center text-[10px] text-slate-400 font-bold bg-white border-t border-slate-200">
          ዘመናዊ የሆቴል መቆጣጠሪያ © 2026
        </footer>
      </div>
    );
  }

  // ── NOT LOGGED IN MODE ──
  if (!user) {
    return (
      <Login
        users={users}
        hotelLocation={hotelLocation}
        onLoginSuccess={setUser}
      />
    );
  }

  // ── LOGGED IN ROLES ROUTER ──
  const renderDashboard = () => {
    switch (user.role) {
      case 'owner':
        return (
          <OwnerDashboard
            users={users}
            store={store}
            waiterDebts={waiterDebts}
            salesHistory={salesHistory}
            waiterRatings={waiterRatings}
            complaints={complaints}
            feedbacks={feedbacks}
            hotelLocation={hotelLocation}
            whatsappNumber={whatsappNumber}
            onSaveWhatsApp={handleSaveWhatsApp}
            onUpdateMarquee={handleUpdateMarquee}
            onCreateStaff={handleCreateStaff}
            onAddItemToStore={handleAddItemToStore}
            onUpdateItemPrice={handleUpdateItemPrice}
            onSaveHotelLocation={handleSaveHotelLocation}
            onClearWaiterDebt={handleClearWaiterDebt}
            onDismissComplaint={handleDismissComplaint}
            barmanReceivedItems={barmanReceivedItems}
            games={games}
            onHandoverToBarman={handleHandoverToBarman}
            onClearBarmanDebt={handleClearBarmanDebt}
            onStartGame={handleStartGame}
            onEndGame={handleEndGame}
          />
        );
      case 'waiter':
        return (
          <WaiterDashboard
            users={users}
            store={store}
            tableOrders={tableOrders}
            waiterDebts={waiterDebts}
            onAddWaiterOrder={handleAddWaiterOrder}
            onSubmitComplaint={handleSubmitComplaint}
            waiterId={user.id}
            waiterName={user.name}
            salesHistory={salesHistory}
            onCloseTable={handleCloseTable}
          />
        );
      case 'barman':
        return (
          <BarmanDashboard
            users={users}
            store={store}
            barmanReceivedItems={barmanReceivedItems}
            waiterDebts={waiterDebts}
            tableOrders={tableOrders}
            onHandoverToWaiter={handleHandoverToWaiter}
            onRecordBarmanSale={handleRecordBarmanSale}
            onAssignWaiterToTable={handleAssignWaiterToTable}
            barmanId={user.id}
            barmanName={user.name}
          />
        );
      case 'game':
        return (
          <GameDashboard
            games={games}
            onStartGame={handleStartGame}
            onEndGame={handleEndGame}
          />
        );
      case 'customer':
        return (
          <CustomerDashboard
            tableNum={1}
            store={store}
            tableOrders={tableOrders}
            users={users}
            onAddCustomerOrder={handleAddCustomerOrder}
            onSubmitRating={handleSubmitRating}
            onSubmitFeedback={handleSubmitFeedback}
          />
        );
      default:
        return (
          <div className="p-8 text-center bg-white rounded-3xl max-w-md mx-auto my-12 shadow">
            <h2 className="text-xl font-bold">👋 እንኳን ደህና መጡ {user.name}!</h2>
            <p className="text-slate-500 mt-2">
              ሚናዎ ገና አልተዘጋጀም። እባክዎ ከባለቤቱ ጋር ይገናኙ።
            </p>
            <button
              onClick={() => setUser(null)}
              className="mt-4 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-bold cursor-pointer"
            >
              ውጣ
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      <div>
        <Marquee text={marqueeText} />
        <div className="max-w-6xl mx-auto p-4 pb-12">
          {/* Top log out header */}
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setUser(null)}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" /> 🚪 ውጣ (Logout)
            </button>
          </div>
          {renderDashboard()}
        </div>
      </div>
      <footer className="py-4 text-center text-[10px] text-slate-400 font-bold bg-white border-t border-slate-200">
        ዘመናዊ የሆቴል መቆጣጠሪያ © 2026
      </footer>
    </div>
  );
}
