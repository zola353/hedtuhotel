import React, { useState } from 'react';
import { User, StoreItem, TableOrder, DebtItem, SalesRecord } from '../types';
import * as XLSX from 'xlsx';
import { 
  Clipboard, Plus, AlertTriangle, Download, 
  Receipt, DollarSign, ArrowRight, UserCheck, CheckCircle, Info 
} from 'lucide-react';

interface WaiterDashboardProps {
  users: User[];
  store: StoreItem[];
  tableOrders: Record<string, TableOrder>;
  waiterDebts: Record<string, DebtItem[] | Record<string, DebtItem>>;
  onAddWaiterOrder: (tableId: number, itemCode: string, qty: number, waiterId: string) => void;
  onSubmitComplaint: (waiterId: string, waiterName: string, itemCode: string, itemName: string, qty: number) => void;
  waiterId: string;
  waiterName: string;
  salesHistory: SalesRecord[];
  onCloseTable: (tableId: number, saleRecord: SalesRecord) => void;
}

function formatCurrency(amount: number) {
  return amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' ብር';
}

function downloadExcel(data: any[], filename: string) {
  try {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'ሪፖርት');
    XLSX.writeFile(wb, filename + '.xlsx');
  } catch (e) {
    console.error(e);
    alert('የኤክሴል ሪፖርት ማውረድ አልተቻለም!');
  }
}

export default function WaiterDashboard({
  users,
  store,
  tableOrders,
  waiterDebts,
  onAddWaiterOrder,
  onSubmitComplaint,
  waiterId,
  waiterName,
  salesHistory,
  onCloseTable,
}: WaiterDashboardProps) {
  // ── state ──
  const [tableInput, setTableInput] = useState('');
  const [selectedCode, setSelectedCode] = useState('');
  const [orderQty, setOrderQty] = useState('1');
  const [complaintItem, setComplaintItem] = useState('');
  const [complaintQtyVal, setComplaintQtyVal] = useState('');
  const [showComplaintDetails, setShowComplaintDetails] = useState(false);
  const [alertMsg, setAlertMsg] = useState('');
  const [checkoutTableId, setCheckoutTableId] = useState<number | null>(null);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [bankName, setBankName] = useState('CBE');
  const [bankRef, setBankRef] = useState('');

  // ── derived ──
  const todayStr = new Date().toDateString();
  const waiterSales = salesHistory
    .filter((s) => s.waiterId === waiterId && new Date(s.date).toDateString() === todayStr)
    .reduce((sum, s) => sum + s.total, 0);

  const rawDebts = waiterDebts[waiterId] || [];
  const myDebts: DebtItem[] = Array.isArray(rawDebts)
    ? rawDebts
    : Object.values(rawDebts);
  const totalDebt = myDebts.reduce((s, d) => s + d.qty * d.price, 0);

  const activeTables = Object.values(tableOrders || {}).filter((o) =>
    o && o.status === 'open' && o.waiterId === waiterId
  );

  // ── handlers ──
  const showAlert = (msg: string) => {
    setAlertMsg(msg);
    setTimeout(() => setAlertMsg(''), 3500);
  };

  const handleAddOrder = () => {
    const tId = parseInt(tableInput);
    if (isNaN(tId) || tId < 1 || tId > 30) {
      showAlert('እባክዎ ትክክለኛ የጠረጴዛ ቁጥር ያስገቡ (1-30)');
      return;
    }
    if (!selectedCode || !orderQty) {
      showAlert('እባክዎ ዕቃና ብዛት ይምረጡ');
      return;
    }
    const qty = parseInt(orderQty);
    if (isNaN(qty) || qty <= 0) {
      showAlert('ትክክለኛ ቁጥር ያስገቡ');
      return;
    }
    const sItem = store.find((i) => i.code === selectedCode);
    if (!sItem) {
      showAlert('ዕቃው አልተገኘም');
      return;
    }
    if (sItem.stock < qty) {
      showAlert(`በቂ ክምችት የለም! ቀሪ: ${sItem.stock}`);
      return;
    }
    onAddWaiterOrder(tId, selectedCode, qty, waiterId);
    setOrderQty('1');
    setSelectedCode('');
    setTableInput('');
    showAlert(`✅ ትዕዛዝ ለጠረጴዛ ${tId} ተጨምሯል!`);
  };

  const handleComplaintSubmit = () => {
    if (!complaintItem || !complaintQtyVal) {
      showAlert('እባክዎ ዕቃና የጎደለውን ብዛት ያስገቡ');
      return;
    }
    const qty = parseInt(complaintQtyVal);
    if (isNaN(qty) || qty <= 0) {
      showAlert('ትክክለኛ ብዛት ያስገቡ');
      return;
    }
    const item = store.find((i) => i.code === complaintItem);
    if (!item) {
      showAlert('ዕቃው አልተገኘም');
      return;
    }
    onSubmitComplaint(waiterId, waiterName, complaintItem, item.name, qty);
    setComplaintQtyVal('');
    setComplaintItem('');
    showAlert('✅ ቅሬታዎ ለባለቤቱ ተልኳል!');
  };

  const handleCheckout = (tableId: number) => {
    setCheckoutTableId(tableId);
    setShowCheckoutModal(true);
  };

  const handleConfirmCheckout = () => {
    if (!checkoutTableId) return;
    const order = tableOrders[String(checkoutTableId)];
    if (!order) return;
    const grandTotal = order.items.reduce((s, i) => s + i.price * i.qty, 0);
    const saleRecord: SalesRecord = {
      id: Date.now().toString(),
      waiterId: order.waiterId || waiterId,
      tableId: String(checkoutTableId),
      items: [...order.items],
      total: grandTotal,
      profit: order.items.reduce((sum, item) => {
        const storeItem = store.find((s) => s.code === item.code);
        const cost = storeItem ? storeItem.cost : item.price;
        return sum + (item.price - cost) * item.qty;
      }, 0),
      date: new Date().toISOString(),
      method: paymentMethod,
      bank: paymentMethod === 'Bank' ? bankName : 'N/A',
      ref: paymentMethod === 'Bank' ? bankRef : 'N/A',
    };
    onCloseTable(checkoutTableId, saleRecord);
    setShowCheckoutModal(false);
    setCheckoutTableId(null);
    setBankRef('');
    showAlert(`✅ ክፍያ ተፈጽሟል! ሂሳብ ተዘግቷል።`);
  };

  const handleExportMySales = () => {
    const mySales = salesHistory
      .filter((s) => s.waiterId === waiterId)
      .map((s, idx) => ({
        'ተ.ቁ': idx + 1,
        'ጠረጴዛ': s.tableId,
        'ምግቦች/መጠጦች': s.items.map((i) => `${i.name} (x${i.qty})`).join(', '),
        'ጠቅላላ ሽያጭ': s.total,
        'ዘዴ': s.method || 'cash',
        'ባንክ': s.bank || '-',
        'ቀን': new Date(s.date).toLocaleString(),
      }));
    if (mySales.length === 0) {
      showAlert('ምንም የሽያጭ ታሪክ የለም።');
      return;
    }
    downloadExcel(mySales, `የኔ_ሽያጭ_ሪፖርት_${waiterName}`);
    showAlert('✅ ፋይሉ ተዘጋጅቷል!');
  };

  return (
    <div className="space-y-6">
      {/* ── Toast Alert ── */}
      {alertMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-white/10 text-sm font-bold max-w-md w-full text-center">
          {alertMsg}
        </div>
      )}

      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 p-5 md:p-6 rounded-3xl shadow-xl text-white">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <span className="bg-white/25 backdrop-blur-md px-3.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-white border border-white/20">
              🍽️ አስተናጋጅ ፓነል
            </span>
            <h2 className="text-2xl font-black tracking-tight mt-2 font-display">
              🍽️ ሰላም፣ {waiterName}
            </h2>
            <p className="text-xs text-white/90 font-medium mt-1">
              የጠረጴዛ ትዕዛዞች ማስተናገጃ እና እዳ መከታተያ
            </p>
          </div>
          <div className="flex flex-col gap-1 items-end bg-black/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 w-full md:w-auto">
            <span className="text-[10px] font-bold text-orange-100 uppercase tracking-wider">
              የዛሬ ጠቅላላ ሽያጭዎ
            </span>
            <span className="text-xl font-black text-white font-mono">
              {formatCurrency(waiterSales)}
            </span>
          </div>
        </div>

        {/* ── Debt summary block ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-5 pt-5 border-t border-white/20">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 flex flex-col justify-between">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-orange-100">
                  ያለብዎት ቀሪ ዕዳ (ለባር)
                </span>
                <span className="text-xl font-black block mt-0.5 text-white font-mono">
                  {formatCurrency(totalDebt)}
                </span>
              </div>
              <button
                onClick={() => setShowComplaintDetails(!showComplaintDetails)}
                className="text-[10px] font-black bg-white text-orange-600 px-3 py-2 rounded-xl shadow cursor-pointer transition-all shrink-0 hover:bg-orange-50 active:scale-95"
              >
                {showComplaintDetails ? 'ዝጋ' : 'እቃ ዝርዝር / ቅሬታ'}
              </button>
            </div>
            {showComplaintDetails && (
              <div className="mt-4 pt-4 border-t border-white/25 space-y-3">
                <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/20 p-2 text-xs max-h-40 overflow-y-auto">
                  <table className="min-w-full text-left text-white/90">
                    <thead>
                      <tr className="border-b border-white/20 text-[10px] font-bold uppercase text-orange-100">
                        <th className="p-1">ዕቃ</th>
                        <th className="p-1 text-center">ቀሪ</th>
                        <th className="p-1 text-right">ዋጋ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myDebts.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="p-4 text-center text-orange-200/60 font-bold italic">
                            ምንም ቀሪ እዳ የለም
                          </td>
                        </tr>
                      ) : (
                        myDebts.map((d, idx) => (
                          <tr key={idx} className="border-b border-white/5 last:border-0 font-semibold">
                            <td className="p-1">{d.name}</td>
                            <td className="p-1 text-center">{d.qty}</td>
                            <td className="p-1 text-right font-mono">
                              {formatCurrency(d.qty * d.price)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="bg-black/30 p-3 rounded-2xl border border-white/10 space-y-2">
                  <span className="block text-[10px] font-extrabold uppercase tracking-wide text-orange-200 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> የዕቃ ቁጥር ልዩነት ወይም ቅሬታ ማቅረቢያ
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={complaintItem}
                      onChange={(e) => setComplaintItem(e.target.value)}
                      className="p-1.5 rounded-xl border border-white/15 bg-slate-800 text-xs font-semibold text-white focus:outline-none focus:border-white"
                    >
                      <option value="">-- ዕቃ ይምረጡ --</option>
                      {myDebts.map((d, idx) => (
                        <option key={idx} value={d.code}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      placeholder="የተሳሳተ ብዛት"
                      value={complaintQtyVal}
                      onChange={(e) => setComplaintQtyVal(e.target.value)}
                      className="p-1.5 rounded-xl border border-white/15 bg-slate-800 text-xs font-semibold text-white placeholder-white/50 text-center focus:outline-none focus:border-white"
                    />
                  </div>
                  <button
                    onClick={handleComplaintSubmit}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-xl text-[10px] shadow-md shadow-red-950/25 cursor-pointer active:scale-95 transition-all"
                  >
                    ለባለቤት ቅሬታ ላክ
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-orange-100">
                አጠቃላይ ሽያጭ ታሪክ
              </span>
              <p className="text-xs text-white/95 mt-1 font-semibold">
                የእርስዎን የዛሬና ያለፉትን የሽያጭ ዝርዝሮች በኤክሴል ማውረድ ይችላሉ።
              </p>
            </div>
            <button
              onClick={handleExportMySales}
              className="mt-4 bg-white/20 hover:bg-white/30 text-white font-black py-2.5 rounded-xl text-xs cursor-pointer border border-white/15 shadow flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              <Download className="w-4 h-4" /> የሽያጭ ፋይል አውርድ (.xlsx)
            </button>
          </div>
        </div>
      </div>

      {/* ── Add Order Form ── */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-orange-500" /> ለጠረጴዛ አዲስ ትዕዛዝ ማዘዣ ፎርም
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">
              ጠረጴዛ ቁጥር (1-30)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              placeholder="ለምሳሌ 5"
              value={tableInput}
              onChange={(e) => setTableInput(e.target.value)}
              className="w-full border border-slate-200 p-2.5 rounded-xl text-xs font-semibold bg-white text-center focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">
              የአገልግሎት/ዕቃ አይነት
            </label>
            <select
              value={selectedCode}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="w-full border border-slate-200 p-2.5 rounded-xl text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-orange-300"
            >
              <option value="">-- ምግቦችና መጠጦች ይምረጡ --</option>
              {store
                .filter((item) => item && item.code && item.name)
                .map((item) => (
                  <option key={item.code} value={item.code}>
                    {`${item.name} (${formatCurrency(item.price)})`}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">
              የእቃዎች ብዛት
            </label>
            <input
              type="number"
              min="1"
              value={orderQty}
              onChange={(e) => setOrderQty(e.target.value)}
              className="w-full border border-slate-200 p-2.5 rounded-xl text-xs font-semibold bg-white text-center focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>
        </div>
        <button
          onClick={handleAddOrder}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-2xl text-xs shadow-md shadow-emerald-500/10 cursor-pointer active:scale-95 transition-all"
        >
          ለጠረጴዛ ትዕዛዝ ጨምር
        </button>
      </div>

      {/* ── Active Tables ── */}
      <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
        <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-1.5">
          <Clipboard className="w-4 h-4 text-orange-500" /> የጠረጴዛዎች ሽያጭና ክፍያ መከታተያ (Tables Monitor)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeTables.length === 0 ? (
            <div className="col-span-full py-10 text-center text-slate-400 italic font-bold text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              በእርስዎ መለያ የተያዙ ምንም ክፍት የጠረጴዛ ትዕዛዞች የሉም
            </div>
          ) : (
            activeTables.map((order) => {
              const tableId = parseInt(order.tableId);
              const tableTotal = order.items.reduce((s, i) => s + i.price * i.qty, 0);
              return (
                <div
                  key={order.tableId}
                  className="border border-slate-100 rounded-2xl shadow-sm p-4 bg-slate-50/50 space-y-3"
                >
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <span className="font-black text-xs text-orange-700">
                      🍽️ ጠረጴዛ {order.tableId}
                    </span>
                    <span className="text-xs font-black text-emerald-600 font-mono">
                      {formatCurrency(tableTotal)}
                    </span>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white text-[10px]">
                    <table className="min-w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-200 font-extrabold text-slate-500">
                        <tr>
                          <th className="p-2">ዕቃ</th>
                          <th className="p-2 text-center">ብዛት</th>
                          <th className="p-2 text-right">ዋጋ</th>
                          <th className="p-2 text-right">ድምር</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-bold">
                        {order.items.map((item, idx) => (
                          <tr key={idx} className="border-b border-slate-100 last:border-0">
                            <td className="p-2 text-slate-800 font-bold">
                              {item.name}{' '}
                              {item.source === 'customer' && (
                                <span className="text-[9px] text-amber-600 bg-amber-50 border border-amber-200 rounded px-1 ml-1">
                                  (በከስተመር የታዘዘ)
                                </span>
                              )}
                            </td>
                            <td className="p-2 text-center text-slate-600">{item.qty}</td>
                            <td className="p-2 text-right font-mono">{formatCurrency(item.price)}</td>
                            <td className="p-2 text-right text-emerald-700 font-extrabold font-mono">
                              {formatCurrency(item.price * item.qty)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button
                    onClick={() => handleCheckout(tableId)}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer shadow transition-all duration-200 active:scale-95"
                  >
                    🧾 ሂሳብ ዝጋ / Checkout
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Checkout Modal ── */}
      {showCheckoutModal && checkoutTableId && tableOrders[String(checkoutTableId)] && (
        <div className="modal-overlay">
          <div className="modal-box">
            <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
              <Receipt className="w-5 h-5 text-orange-500" /> ሂሳብ መዝጊያ - ጠረጴዛ {checkoutTableId}
            </h3>
            <div className="bg-slate-50 p-3 rounded-xl mb-4 text-xs space-y-1">
              {tableOrders[String(checkoutTableId)].items.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.name} x{item.qty}{' '}
                    {item.source === 'customer' && (
                      <span className="text-[8px] text-amber-600 bg-amber-50 px-1 rounded">
                        (በከስተመር የታዘዘ)
                      </span>
                    )}
                  </span>
                  <span className="font-bold font-mono">
                    {formatCurrency(item.price * item.qty)}
                  </span>
                </div>
              ))}
              <div className="border-t pt-2 mt-2 font-black text-sm text-orange-600 flex justify-between">
                <span>ጠቅላላ</span>
                <span className="font-mono">
                  {formatCurrency(
                    tableOrders[String(checkoutTableId)].items.reduce(
                      (s, i) => s + i.price * i.qty,
                      0
                    )
                  )}
                </span>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  የክፍያ መንገድ
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border p-2.5 rounded-xl text-sm font-bold bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Cash">Cash (ጥሬ ገንዘብ)</option>
                  <option value="Bank">Bank (ባንክ)</option>
                  <option value="TeleBirr">TeleBirr</option>
                </select>
              </div>

              {paymentMethod === 'Bank' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      ባንክ
                    </label>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full border p-2.5 rounded-xl text-sm font-bold bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    >
                      <option value="CBE">CBE</option>
                      <option value="Awash">Awash</option>
                      <option value="Dashen">Dashen</option>
                      <option value="Zemen">Zemen</option>
                      <option value="Oromia">Oromia</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      የማመሳከሪያ ቁጥር
                    </label>
                    <input
                      type="text"
                      value={bankRef}
                      onChange={(e) => setBankRef(e.target.value)}
                      placeholder="ለምሳሌ REF-12345"
                      className="w-full border p-2.5 rounded-xl text-sm font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 mt-2">
                <button
                  onClick={handleConfirmCheckout}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-bold text-sm shadow cursor-pointer text-center"
                >
                  ክፍያ አረጋግጥ
                </button>
                <button
                  onClick={() => {
                    setShowCheckoutModal(false);
                    setCheckoutTableId(null);
                    setBankRef('');
                  }}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 py-2.5 rounded-xl font-bold text-sm cursor-pointer text-center"
                >
                  ዝጋ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
