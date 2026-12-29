import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Plus,
  Trash2,
  Download,
  FileText,
  CheckSquare,
  Square,
  ArrowRightCircle,
} from 'lucide-react';
import { getLocalDateStr, getMonthStartStr, formatDateHindi } from '../utils/dateHelpers';
import { exportToExcel, exportA4Pdf } from '../utils/exportHelpers';

export default function ExpensesTab({
  mess,
  isManager,
  expenses,
  shoppingItems,
  onAddExpense,
  onDeleteExpense,
  onAddShoppingItem,
  onToggleShoppingItem,
  onDeleteShoppingItem,
}) {
  const [fromDate, setFromDate] = useState(getMonthStartStr());
  const [toDate, setToDate] = useState(getLocalDateStr(0));

  // Add Expense form
  const [date, setDate] = useState(getLocalDateStr(0));
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('राशन (Ration)');
  const [notes, setNotes] = useState('');

  // Shopping list form
  const [shopName, setShopName] = useState('');
  const [shopQty, setShopQty] = useState('');
  const [shopUnit, setShopUnit] = useState('kg');
  const [shopEst, setShopEst] = useState('');

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => e.date >= fromDate && e.date <= toDate)
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [expenses, fromDate, toDate]);

  const totalExpense = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
  }, [filteredExpenses]);

  const setPresetDays = (days) => {
    setFromDate(getLocalDateStr(-(days - 1)));
    setToDate(getLocalDateStr(0));
  };

  const handleAddExp = (e) => {
    e.preventDefault();
    if (!itemName.trim() || !amount) return;
    onAddExpense({
      date,
      itemName: itemName.trim(),
      quantity: Number(quantity || 1),
      unit,
      amount: Number(amount),
      category,
      notes: notes.trim(),
    });
    setItemName('');
    setQuantity('');
    setAmount('');
    setNotes('');
  };

  const handleAddShop = (e) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    onAddShoppingItem({
      itemName: shopName.trim(),
      quantity: Number(shopQty || 1),
      unit: shopUnit,
      estimatedCost: Number(shopEst || 0),
    });
    setShopName('');
    setShopQty('');
    setShopEst('');
  };

  const handleMoveToExpense = (item) => {
    const finalAmt = window.prompt(
      `"${item.itemName}" (${item.quantity} ${item.unit}) कितने रुपए में खरीदा गया?`,
      String(item.estimatedCost || '')
    );
    if (finalAmt === null) return;
    const num = Number(finalAmt);
    if (!Number.isFinite(num) || num <= 0) return;
    onAddExpense({
      date: getLocalDateStr(0),
      itemName: item.itemName,
      quantity: item.quantity,
      unit: item.unit,
      amount: num,
      category: 'राशन (Ration)',
      notes: 'खरीदारी लिस्ट से जोड़ा गया',
    });
    if (item.status !== 'purchased') {
      onToggleShoppingItem(item);
    }
  };

  const handleExportExcel = () => {
    const rows = filteredExpenses.map((e, i) => ({
      'क्र.': i + 1,
      'दिनांक': formatDateHindi(e.date),
      'सामान का नाम': e.itemName,
      'मात्रा': e.quantity,
      'इकाई': e.unit,
      'श्रेणी': e.category || '-',
      'राशि (₹)': e.amount,
      'विवरण': e.notes || '',
    }));
    exportToExcel(rows, 'Expenses', `expenses_${fromDate}_to_${toDate}`);
  };

  const handleExportPdf = () => {
    exportA4Pdf({
      title: `${mess.name} - Ration & Expense Register`,
      subtitle: `Period: ${formatDateHindi(fromDate)} to ${formatDateHindi(toDate)}`,
      metaLines: [`Total Expenditure: Rs. ${totalExpense.toFixed(2)} | Total Entries: ${filteredExpenses.length}`],
      columns: ['#', 'Date', 'Item Name', 'Qty', 'Unit', 'Category', 'Amount (Rs.)'],
      rows: filteredExpenses.map((e, i) => [
        i + 1,
        formatDateHindi(e.date),
        e.itemName,
        e.quantity,
        e.unit,
        e.category || '-',
        Number(e.amount).toFixed(2),
      ]),
      fileName: `expenses_${fromDate}_to_${toDate}`,
      footerNote: `Total: Rs. ${totalExpense.toFixed(2)}   |   Mess Manager Signature: ______________________`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Filter & Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              राशन व सामान खरीदारी खर्च (Mess Expenses)
            </h2>
            <p className="text-xs text-slate-500">
              10 दिन, 1 माह, 2 माह या किसी भी अवधि का पूरा खर्च देखें व एक्सपोर्ट करें
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPresetDays(10)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              10 दिन
            </button>
            <button
              type="button"
              onClick={() => {
                setFromDate(getMonthStartStr());
                setToDate(getLocalDateStr(0));
              }}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              यह माह
            </button>
            <button
              type="button"
              onClick={() => setPresetDays(60)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              2 माह
            </button>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
            <span className="text-slate-400">से</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-[#0f294a] text-white rounded-xl mb-6">
          <div>
            <div className="text-xs text-slate-300">
              चयनित अवधि का कुल खर्च ({formatDateHindi(fromDate)} – {formatDateHindi(toDate)})
            </div>
            <div className="text-3xl font-bold mt-1">₹{totalExpense.toFixed(2)}</div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-white/15 hover:bg-white/25 rounded-lg text-sm font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Excel
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-sm font-semibold flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" /> A4 PDF
            </button>
          </div>
        </div>

        {isManager && (
          <form onSubmit={handleAddExp} className="grid sm:grid-cols-2 md:grid-cols-6 gap-3 mb-6 p-4 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">दिनांक</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">सामान का नाम *</label>
              <input
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="जैसे: आटा, सरसों तेल, सब्ज़ी, गैस"
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">मात्रा व इकाई</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  step="0.01"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="मात्रा"
                  className="w-1/2 px-2 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                />
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-1/2 px-1.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="kg">किलो (kg)</option>
                  <option value="liter">लीटर (L)</option>
                  <option value="pcs">नग (pcs)</option>
                  <option value="packet">पैकेट</option>
                  <option value="cylinder">सिलेंडर</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">कुल राशि (₹) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="₹ राशि"
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2 px-4 bg-[#0f294a] hover:bg-[#163a66] text-white font-semibold rounded-lg text-sm flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> खर्च जोड़ें
              </button>
            </div>
            <div className="sm:col-span-2 md:col-span-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="राशन (Ration)">राशन (आटा, दाल, चावल, तेल)</option>
                <option value="सब्ज़ी-दूध (Veg & Dairy)">सब्ज़ी, दूध, पनीर</option>
                <option value="गैस-ईंधन (Gas & Fuel)">गैस सिलेंडर व ईंधन</option>
                <option value="अन्य (Other)">मसाले व अन्य सामान</option>
              </select>
            </div>
            <div className="sm:col-span-2 md:col-span-3">
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="दुकान / बिल नंबर या टिप्पणी (वैकल्पिक)"
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              />
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <th className="p-3">दिनांक</th>
                <th className="p-3">सामान का नाम</th>
                <th className="p-3">मात्रा</th>
                <th className="p-3">श्रेणी</th>
                <th className="p-3 text-right">राशि (₹)</th>
                {isManager && <th className="p-3 text-right">हटाएं</th>}
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.map((e) => (
                <tr key={e.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-3 text-slate-600">{formatDateHindi(e.date)}</td>
                  <td className="p-3">
                    <div className="font-semibold text-slate-900">{e.itemName}</div>
                    {e.notes && <div className="text-xs text-slate-500">{e.notes}</div>}
                  </td>
                  <td className="p-3 font-medium">
                    {e.quantity} {e.unit}
                  </td>
                  <td className="p-3 text-xs text-slate-600">{e.category}</td>
                  <td className="p-3 text-right font-bold text-slate-900">
                    ₹{Number(e.amount).toFixed(2)}
                  </td>
                  {isManager && (
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteExpense(e.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {filteredExpenses.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    इस अवधि में कोई खर्च दर्ज नहीं है।
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shopping List: What needs to be bought */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <ShoppingBag className="w-5 h-5 text-amber-600" />
          <h3 className="text-lg font-bold text-slate-900">
            खरीदारी लिस्ट (क्या-क्या सामान खरीदना है)
          </h3>
        </div>

        {isManager && (
          <form onSubmit={handleAddShop} className="grid sm:grid-cols-5 gap-3 mb-4">
            <input
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="खरीदने वाला सामान (जैसे: चीनी)"
              className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <div className="flex gap-1">
              <input
                type="number"
                step="0.01"
                value={shopQty}
                onChange={(e) => setShopQty(e.target.value)}
                placeholder="मात्रा"
                className="w-1/2 px-2 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={shopUnit}
                onChange={(e) => setShopUnit(e.target.value)}
                className="w-1/2 px-1.5 py-2 border border-slate-300 rounded-lg text-sm"
              >
                <option value="kg">kg</option>
                <option value="liter">L</option>
                <option value="pcs">pcs</option>
                <option value="packet">पैकेट</option>
              </select>
            </div>
            <input
              type="number"
              value={shopEst}
              onChange={(e) => setShopEst(e.target.value)}
              placeholder="अनुमानित ₹"
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="py-2 px-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg text-sm"
            >
              + लिस्ट में जोड़ें
            </button>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {shoppingItems.map((item) => (
            <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {isManager && (
                  <button
                    type="button"
                    onClick={() => onToggleShoppingItem(item)}
                    className="text-slate-600 hover:text-[#0f294a]"
                  >
                    {item.status === 'purchased' ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>
                )}
                <div>
                  <div
                    className={`font-semibold ${
                      item.status === 'purchased' ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {item.itemName} — {item.quantity} {item.unit}
                  </div>
                  {item.estimatedCost > 0 && (
                    <div className="text-xs text-slate-500">अनुमानित मूल्य: ₹{item.estimatedCost}</div>
                  )}
                </div>
              </div>
              {isManager && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveToExpense(item)}
                    className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1"
                  >
                    <ArrowRightCircle className="w-3.5 h-3.5" /> खर्च में जोड़ें
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteShoppingItem(item.id)}
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
          {shoppingItems.length === 0 && (
            <div className="py-4 text-center text-sm text-slate-500">
              खरीदारी लिस्ट खाली है।
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
