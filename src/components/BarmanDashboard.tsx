import React, { useState } from 'react';
import { User, StoreItem, TableOrder, DebtItem } from '../types';
import { 
  Beer, ArrowRight, Clipboard, Plus, DollarSign, 
  CheckCircle, Users, ShoppingCart, Info, AlertTriangle, UserCheck 
} from 'lucide-react';

interface BarmanDashboardProps {
  users: User[];
  store: StoreItem[];
  barmanReceivedItems: Record<string, Record<string, { name: string; qty: number; price: number }>>;
  waiterDebts: Record<string, DebtItem[] | Record<string, DebtItem>>;
  tableOrders: Record<string, TableOrder>;
  onHandoverToWaiter: (barmanId: string, waiterId: string, itemCode: string, qty: number) => void;
  onRecordBarmanSale: (barmanId: string, itemCode: string, qty: number) => void;
  onAssignWaiterToTable: (tableId: number, waiterId: string) => void;
  barmanId: string;
  barmanName: string;
}

function formatCurrency(amount: number) {
  return amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' ብር';
}

export default function BarmanDashboard({
  users,
  store,
  barmanReceivedItems,
  waiterDebts,
  tableOrders,
  onHandoverToWaiter,
  onRecordBarmanSale,
  onAssignWaiterToTable,
  barmanId,
  barmanName,
}: BarmanDashboardProps) {
  // ── state ──
  const [selectedWaiter, setSelectedWaiter] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [handoverQty, setHandoverQty] = useState('1');
  const [saleItemCode, setSaleItemCode] = useState('');
  const [saleQty, setSaleQty] = useState('1');
  const [viewWaiterId, setViewWaiterId] = useState<string | null>(null);
  const [assignWaiterMap, setAssignWaiterMap] = useState<Record<string, string>>({});

  // ── calculations ──
  const bStock = barmanReceivedItems[barmanId] || {};
  const stockItems = Object.entries(bStock).filter(([_, item]) => item && item.qty > 0);
  const totalStockValue = stockItems.reduce((sum, [_, item]) => sum + (item.qty || 0) * (item.price || 0), 0);

  let totalIssuedValue = 0;
  const waiters = users.filter((u) => u.role === 'waiter');
  const waiterIssuedMap: Record<string, { name: string; total: number; debts: DebtItem[] }> = {};

  waiters.forEach((w) => {
    const rawDebts = waiterDebts[w.id] || [];
    const debts: DebtItem[] = Array.isArray(rawDebts) ? rawDebts : Object.values(rawDebts);
    const total = debts.reduce((s, d) => s + d.qty * d.price, 0);
    waiterIssuedMap[w.id] = { name: w.name, total, debts };
    totalIssuedValue += total;
  });

  const balance = totalStockValue - totalIssuedValue;
  const availableForHandover = stockItems.map(([code, item]) => ({ code, ...item }));

  // Filter incoming customer orders which are open, have customer items, and have NO waiter assigned yet
  const incomingOrders = Object.values(tableOrders || {}).filter((o) =>
    o && o.status === 'open' && (!o.waiterId) && o.items && o.items.some((i) => i.source === 'customer')
  );

  const handleHandover = () => {
    if (!selectedWaiter || !itemCode || !handoverQty) {
      alert('እባክዎ ሙሉ መረጃ ይሙሉ!');
      return;
    }
    const qty = parseInt(handoverQty);
    if (isNaN(qty) || qty <= 0) {
      alert('ትክክለኛ ቁጥር ያስገቡ');
      return;
    }
    const stockItem = bStock[itemCode];
    if (!stockItem || stockItem.qty < qty) {
      alert(`በቂ ክምችት የለም! ቀሪ: ${stockItem?.qty || 0}`);
      return;
    }
    onHandoverToWaiter(barmanId, selectedWaiter, itemCode, qty);
    setHandoverQty('1');
    setItemCode('');
    alert('✅ እቃው ለአስተናጋጁ ተላልፏል!');
  };

  const handleDirectSale = () => {
    if (!saleItemCode || !saleQty) {
      alert('እባክዎ እቃ እና ብዛት ይምረጡ!');
      return;
    }
    const qty = parseInt(saleQty);
    if (isNaN(qty) || qty <= 0) {
      alert('ትክክለኛ ቁጥር ያስገቡ');
      return;
    }
    const stockItem = bStock[saleItemCode];
    if (!stockItem || stockItem.qty < qty) {
      alert(`በቂ ክምችት የለም! ቀሪ: ${stockItem?.qty || 0}`);
      return;
    }
    onRecordBarmanSale(barmanId, saleItemCode, qty);
    setSaleQty('1');
    setSaleItemCode('');
    alert('✅ direct ሽያጭ ተመዝግቧል!');
  };

  const handleDispatchToWaiter = (tableId: number) => {
    const waiterId = assignWaiterMap[String(tableId)];
    if (!waiterId) {
      alert('እባክዎ መጀመሪያ አስተናጋጅ ይምረጡ!');
      return;
    }
    onAssignWaiterToTable(tableId, waiterId);
    alert(`🚀 ትዕዛዙ ለአስተናጋጅ ተልኳል! ባርማን ላይ ያለው ትዕዛዝ ተጠርጓል።`);
  };

  const selectedWaiterData = viewWaiterId ? waiterIssuedMap[viewWaiterId] : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 md:p-6 rounded-3xl shadow-md border-t-4 border-indigo-500">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2 font-display">
              <Beer className="w-6 h-6 text-indigo-500" /> የባርማን ፓነል - {barmanName}
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-1">
              ክምችት መመልከት፣ ለአስተናጋጆች ማስረከብ እና ቀጥታ ሽያጭ መመዝገብ
            </p>
          </div>
          <span className="text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 px-3 py-1.5 rounded-full self-start md:self-center">
            ባርማን: {barmanName}
          </span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-emerald-50 p-4 rounded-3xl border border-emerald-200 flex justify-between items-center shadow-sm">
          <span className="text-xs font-bold text-emerald-700">📥 ከባለቤት የተረከበ</span>
          <span className="text-lg font-black text-emerald-600 font-mono">{formatCurrency(totalStockValue)}</span>
        </div>
        <div className="bg-red-50 p-4 rounded-3xl border border-red-200 flex justify-between items-center shadow-sm">
          <span className="text-xs font-bold text-red-700">📤 ለአስተናጋጆች ያስረከበ</span>
          <span className="text-lg font-black text-red-600 font-mono">{formatCurrency(totalIssuedValue)}</span>
        </div>
        <div className={`p-4 rounded-3xl border flex justify-between items-center shadow-sm ${balance >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'}`}>
          <span className={`text-xs font-bold ${balance >= 0 ? 'text-blue-700' : 'text-amber-700'}`}>⚖️ ቀሪ ባላንስ</span>
          <span className={`text-lg font-black font-mono ${balance >= 0 ? 'text-blue-600' : 'text-amber-600'}`}>{formatCurrency(balance)}</span>
        </div>
      </div>

      {/* Current Stock */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-3">
        <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
          <ShoppingCart className="w-4 h-4 text-indigo-500" /> የአሁን ክምችት
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-slate-50 font-extrabold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="p-3">ዕቃ</th>
                <th className="p-3 text-center">ቀሪ</th>
                <th className="p-3 text-right">ዋጋ</th>
                <th className="p-3 text-right">ድምር</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold">
              {stockItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-slate-400 italic font-bold">
                    በእጅዎ ላይ ምንም ዕቃ የለም
                  </td>
                </tr>
              ) : (
                stockItems.map(([code, item]) => (
                  <tr key={code} className="hover:bg-slate-50/50">
                    <td className="p-3 font-bold text-slate-800">{item.name}</td>
                    <td className="p-3 text-center font-black text-indigo-600">{item.qty}</td>
                    <td className="p-3 text-right font-mono">{formatCurrency(item.price)}</td>
                    <td className="p-3 text-right text-emerald-600 font-extrabold font-mono">
                      {formatCurrency(item.qty * item.price)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dispatch Customer Orders (NEW/UPDATED WORKFLOW) */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5 border-b pb-2">
          <ShoppingCart className="w-4 h-4 text-amber-500" /> 🔔 ከደንበኞች የመጡ አዳዲስ ትዕዛዞች (Orders from Customers)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {incomingOrders.length === 0 ? (
            <p className="text-xs text-slate-400 italic col-span-2 text-center py-6 font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              ምንም አዲስ ያልተመደበ የደንበኛ ትዕዛዝ የለም
            </p>
          ) : (
            incomingOrders.map((order) => {
              const tableId = parseInt(order.tableId);
              const total = order.items.reduce((s, i) => s + i.price * i.qty, 0);
              const customerItems = order.items.filter((i) => i.source === 'customer');

              return (
                <div key={order.tableId} className="bg-amber-50/30 p-4 rounded-2xl border border-amber-200 flex flex-col justify-between gap-3 shadow-sm">
                  <div>
                    <div className="flex justify-between items-center border-b border-amber-100 pb-1.5 mb-2">
                      <span className="font-extrabold text-xs text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
                        🍽️ ጠረጴዛ {order.tableId}
                      </span>
                      <span className="text-xs font-black text-emerald-600 font-mono">
                        {formatCurrency(total)}
                      </span>
                    </div>
                    <div className="space-y-1 bg-white p-2.5 rounded-xl border border-amber-100/50 max-h-32 overflow-y-auto">
                      {customerItems.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-xs text-slate-700 font-semibold">
                          <span>{item.name} <span className="text-[10px] text-amber-600">(በከስተመር የታዘዘ)</span></span>
                          <span className="font-bold text-slate-800">x{item.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-dashed border-amber-200">
                    <label className="block text-[10px] font-bold text-amber-800 uppercase">
                      ይህንን ትዕዛዝ ለአስተናጋጅ ጫን/መድብ
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={assignWaiterMap[order.tableId] || ''}
                        onChange={(e) => setAssignWaiterMap({ ...assignWaiterMap, [order.tableId]: e.target.value })}
                        className="flex-1 border border-slate-200 p-2 rounded-xl text-xs font-bold bg-white focus:outline-none"
                      >
                        <option value="">-- አስተናጋጅ ይምረጡ --</option>
                        {waiters.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleDispatchToWaiter(tableId)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-2 rounded-xl text-[10px] cursor-pointer transition-all shrink-0 shadow-md"
                      >
                        ለአስተናጋጅ ጫን
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Handover to Waiter Form */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
          <ArrowRight className="w-4 h-4 text-indigo-500" /> ለአስተናጋጅ ዕቃ ማስረከብ (Handover to Waiter)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">አስተናጋጅ</label>
            <select
              value={selectedWaiter}
              onChange={(e) => setSelectedWaiter(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">-- ይምረጡ --</option>
              {waiters.map((w) => (
                <option key={w.id} value={w.id}>
                  {`${w.name} (${w.id})`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">ዕቃ</label>
            <select
              value={itemCode}
              onChange={(e) => setItemCode(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">-- ይምረጡ --</option>
              {availableForHandover.map((item) => (
                <option key={item.code} value={item.code}>
                  {`${item.name} (ቀሪ: ${item.qty})`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">ብዛት</label>
            <input
              type="number"
              min="1"
              value={handoverQty}
              onChange={(e) => setHandoverQty(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs font-black bg-white text-center focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <button
          onClick={handleHandover}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-bold text-sm shadow cursor-pointer transition-all duration-200 active:scale-95"
        >
          አስረክብ
        </button>
      </div>

      {/* Direct Sale (from Bar) */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
          <DollarSign className="w-4 h-4 text-emerald-600" /> ቀጥታ ሽያጭ (ከባር ለደንበኛ)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">ዕቃ</label>
            <select
              value={saleItemCode}
              onChange={(e) => setSaleItemCode(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- ይምረጡ --</option>
              {availableForHandover.map((item) => (
                <option key={item.code} value={item.code}>
                  {`${item.name} (ቀሪ: ${item.qty})`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase">ብዛት</label>
            <input
              type="number"
              min="1"
              value={saleQty}
              onChange={(e) => setSaleQty(e.target.value)}
              className="w-full border p-2.5 rounded-xl text-xs font-black bg-white text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <button
          onClick={handleDirectSale}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-sm shadow cursor-pointer transition-all duration-200 active:scale-95"
        >
          ሽያጭ መዝግብ
        </button>
      </div>

      {/* Issued Summary for Waiters */}
      <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 space-y-4">
        <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-indigo-500" /> ለአስተናጋጆች የተሰጠ ማጠቃለያ
        </h3>
        <div className="flex flex-wrap gap-2">
          {waiters.map((w) => {
            const data = waiterIssuedMap[w.id];
            if (!data || data.total === 0) return null;
            return (
              <button
                key={w.id}
                onClick={() => setViewWaiterId(viewWaiterId === w.id ? null : w.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${viewWaiterId === w.id ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-200'}`}
              >
                {`${w.name} (${formatCurrency(data.total)})`}
              </button>
            );
          })}
          {Object.values(waiterIssuedMap).every((d) => d.total === 0) && (
            <span className="text-xs text-slate-400 italic">
              ለማንም አስተናጋጅ እስካሁን አላስረከቡም
            </span>
          )}
        </div>
        {viewWaiterId && selectedWaiterData && (
          <div className="bg-slate-50 p-4 rounded-2xl border space-y-2">
            <h4 className="font-bold text-sm text-slate-700">
              🔍 ለአስተናጋጅ {selectedWaiterData.name} የተሰጡ ዕቃዎች
            </h4>
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white text-xs text-left rounded-xl border border-slate-200 overflow-hidden">
                <thead className="bg-slate-100 font-extrabold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="p-3">ዕቃ</th>
                    <th className="p-3 text-center">ብዛት</th>
                    <th className="p-3 text-right">ዋጋ በአንድ</th>
                    <th className="p-3 text-right">ጠቅላላ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-semibold text-slate-700">
                  {selectedWaiterData.debts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-3 text-center text-slate-400 italic">
                        ምንም የለም
                      </td>
                    </tr>
                  ) : (
                    selectedWaiterData.debts.map((d, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="p-3 font-bold text-slate-800">{d.name}</td>
                        <td className="p-3 text-center font-black text-indigo-600">{d.qty}</td>
                        <td className="p-3 text-right font-mono">{formatCurrency(d.price)}</td>
                        <td className="p-3 text-right font-black text-red-600 font-mono">
                          {formatCurrency(d.qty * d.price)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="text-right font-black text-red-600 text-sm font-mono">
              ጠቅላላ: {formatCurrency(selectedWaiterData.total)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
