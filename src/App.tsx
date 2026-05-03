import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  LogOut, 
  Wallet, 
  Receipt, 
  TrendingUp, 
  TrendingDown, 
  ArrowRight,
  Calculator,
  X,
  Loader2
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import { ledgerService } from './services/ledgerService';
import { Expense, User, Settlement, UserBalance } from './types';
import { cn, formatCurrency } from './lib/utils';
import { format } from 'date-fns';

// --- Shared Components ---

const SLOGANS = [
  "Hostel life asaan, kharchay pareshan! 🎒",
  "Hisaab saaf, dosti qaim. 🤝",
  "Aik aik rupay ka sahi calculation. 💸",
  "Roommates ke beech ab koi shikwa nahi. ✨",
  "Kharchon ka tension choro, parhai pe dhyan do. 📚",
  "Digital ledger, hostel ka naya yaar. 📱",
  "Khana, pina aur rehna... sab ka hisaab yahan. 🥙",
  "Doston ke saath kharchay, Khata ke saath sukoon. 🧘",
  "Ab koi nahi bhoolay ga kisne kitnay paise diye. ✅",
  "Smart roommates, smarter calculations. 🧠"
];

function Button({ 
  children, 
  onClick, 
  className, 
  variant = 'primary', 
  isLoading = false,
  type = 'button'
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  className?: string, 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost',
  isLoading?: boolean,
  type?: 'button' | 'submit'
}) {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'bg-white text-slate-900 border border-slate-200 hover:bg-slate-50',
    danger: 'bg-rose-500 text-white hover:bg-rose-600',
    ghost: 'bg-transparent text-slate-500 hover:bg-slate-100'
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isLoading}
      className={cn(
        'px-4 py-2 rounded-xl h-11 font-medium transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:active:scale-100',
        variants[variant],
        className
      )}
    >
      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : children}
    </button>
  );
}

// --- Main App Component ---

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettlement, setShowSettlement] = useState(false);
  const randomSlogan = React.useMemo(() => SLOGANS[Math.floor(Math.random() * SLOGANS.length)], []);

  // Derived State
  const { settlements, userBalances } = ledgerService.calculateSettlements(expenses, users);
  const myBalance = userBalances.find(b => b.user.uid === user?.uid);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        await ledgerService.syncUser(fbUser);
        setUser(fbUser);
      } else {
        setUser(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubExpenses = ledgerService.subscribeToExpenses(setExpenses);
      const unsubUsers = ledgerService.subscribeToUsers(setUsers);
      return () => {
        unsubExpenses();
        unsubUsers();
      };
    }
  }, [user]);

  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      if (error.code !== 'auth/popup-closed-by-user') {
        console.error('Login failed', error);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white p-10 rounded-3xl shadow-2xl shadow-slate-200 text-center border border-slate-100"
        >
          <div className="w-24 h-24 bg-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-indigo-100">
            <Wallet className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-slate-800 tracking-tight mb-3">Hostel Khata</h1>
          <p className="text-slate-500 mb-10 text-lg">Roommates ke kharchon ka asaan hisaab kitab.</p>
          <Button onClick={handleLogin} isLoading={isLoggingIn} className="w-full h-16 text-lg shadow-lg shadow-indigo-200">
            Google se Login Karein
          </Button>
          <footer className="mt-12 text-slate-400 text-xs font-medium">
            © Shahnaz Memon 2026
          </footer>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800">
      {/* Top Navbar */}
      <nav className="h-14 sm:h-16 bg-white border-b border-slate-200 px-4 sm:px-12 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-9 sm:h-9 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-100">
            <Wallet className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
          </div>
          <span className="text-lg sm:text-xl font-bold tracking-tight text-slate-800">Khata</span>
          <span className="hidden xs:inline-block ml-1 text-[9px] font-bold px-1.5 py-0.5 bg-indigo-50 text-indigo-600 rounded-full uppercase tracking-widest whitespace-nowrap">
            Aapka Ledger
          </span>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4">
          <Button onClick={() => setShowAddModal(true)} className="hidden sm:flex h-10 px-4 text-sm shadow-indigo-100">
            <Plus className="w-4 h-4" /> Kharcha Add Karein
          </Button>
          <div className="flex items-center gap-2 sm:gap-3 sm:pl-4 sm:border-l border-slate-200">
            <div className="hidden sm:block text-right leading-tight">
              <p className="text-sm font-bold text-slate-800">{user.displayName?.split(' ')[0]}</p>
              <button onClick={handleLogout} className="text-[10px] font-bold text-rose-500 uppercase tracking-wider hover:underline">Log Out</button>
            </div>
            <img src={user.photoURL || ''} alt="" className="w-8 h-8 sm:w-9 sm:h-9 rounded-full ring-2 ring-indigo-50 shadow-sm cursor-pointer" onClick={handleLogout} />
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-12 space-y-6 sm:space-y-8">
        {/* Welcome Header */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1 px-1 sm:px-0"
        >
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex flex-wrap items-center gap-2">
            Khushamdeed, <span className="text-indigo-600">{user.displayName?.split(' ')[0]}</span>! 👋
          </h2>
          <p className="text-slate-500 font-medium text-xs sm:text-base leading-relaxed max-w-md">
            {randomSlogan}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Content Column */}
          <div className="lg:col-span-8 space-y-8">
            {/* Balance Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-32 sm:h-36">
                <p className="text-[11px] sm:text-sm font-semibold text-slate-500 uppercase tracking-wider">Aapka Balance</p>
                <div className="flex items-end justify-between">
                  <h2 className={cn(
                    "text-2xl sm:text-3xl font-bold font-mono",
                    (myBalance?.netAmount || 0) >= 0 ? "text-emerald-500" : "text-rose-500"
                  )}>
                    {formatCurrency(myBalance?.netAmount || 0)}
                  </h2>
                  <span className={cn(
                    "text-[9px] sm:text-[10px] px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md font-bold uppercase tracking-widest",
                    (myBalance?.netAmount || 0) >= 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                  )}>
                    {(myBalance?.netAmount || 0) >= 0 ? 'Cash In' : 'Cash Out'}
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-32 sm:h-36">
                <p className="text-[11px] sm:text-sm font-semibold text-slate-500 uppercase tracking-wider">Kul Kharcha</p>
                <div className="flex items-end justify-between">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-800 font-mono">
                    {formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))}
                  </h2>
                  <span className="text-[9px] sm:text-[10px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-md font-bold uppercase tracking-widest">Sabka</span>
                </div>
              </div>

              <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-32 sm:h-36">
                <p className="text-[11px] sm:text-sm font-semibold text-slate-500 uppercase tracking-wider">Room Mates</p>
                <div className="flex items-end justify-between">
                  <h2 className="text-2xl sm:text-3xl font-bold text-slate-800">{users.length.toString().padStart(2, '0')}</h2>
                  <div className="flex -space-x-1.5 sm:-space-x-2">
                    {users.slice(0, 4).map((u, i) => (
                      <div key={u.uid} className={cn(
                        "w-6 h-6 sm:w-7 sm:h-7 rounded-full ring-2 ring-white shadow-sm overflow-hidden",
                        i === 0 ? "bg-indigo-500" : i === 1 ? "bg-emerald-500" : i === 2 ? "bg-rose-500" : "bg-amber-500"
                      )}>
                        <img src={u.photoURL || ''} alt="" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Bar - Desktop */}
            <div className="hidden sm:flex items-center gap-4 py-2">
               <Button onClick={() => setShowAddModal(true)} className="px-8 h-12">
                 <Plus className="w-5 h-5" /> Kharcha Likhein
               </Button>
               <Button onClick={() => setShowSettlement(true)} variant="secondary" className="px-8 h-12">
                 <Calculator className="w-5 h-5" /> Hisaab Dekhein
               </Button>
            </div>

            {/* Recent Activity Feed */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                  Haaliya Kharchay
                  <span className="text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full">KALAAM</span>
                </h3>
                <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-widest">Live Sync</span>
              </div>
              
              <div className="divide-y divide-slate-50">
                {expenses.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-slate-400 font-medium italic">No ledger activity detected yet.</p>
                  </div>
                ) : (
                  expenses.map((expense, idx) => (
                    <ExpenseItem 
                      key={expense.id} 
                      expense={expense} 
                      users={users} 
                      idx={idx} 
                      isOwn={expense.paidBy === user.uid}
                    />
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Sidebar - Optimized Settlements Column */}
          <div className="lg:col-span-4 space-y-6">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-indigo-900 rounded-3xl p-8 text-white shadow-2xl shadow-indigo-900/20 relative overflow-hidden min-h-[400px] flex flex-col"
            >
              {/* Background Glows */}
              <div className="absolute -right-20 -top-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl" />
              <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />
              
              <div className="relative z-10 flex-1 flex flex-col">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/10">
                    <TrendingUp className="w-6 h-6 text-indigo-300" />
                  </div>
                  <h3 className="text-xl font-bold tracking-tight">Asaan Settlement</h3>
                </div>

                <p className="text-indigo-200 text-sm mb-8 leading-relaxed font-medium italic opacity-80">
                  AI algorithm se transactions kam ki gayi hain taake hisaab barabar ho sakay.
                </p>

                <div className="space-y-4 flex-1">
                  {settlements.length === 0 ? (
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center backdrop-blur-sm">
                      <p className="text-indigo-200 font-medium">Sabka hisaab barabar hai! 🎉</p>
                    </div>
                  ) : (
                    settlements.slice(0, 4).map((s, idx) => {
                      const from = users.find(u => u.uid === s.from);
                      const to = users.find(u => u.uid === s.to);
                      return (
                        <div key={idx} className="bg-white/5 border border-white/5 rounded-xl p-4 flex items-center justify-between backdrop-blur-md transition-all hover:bg-white/10 group">
                          <div className="flex flex-col">
                            <span className="text-[9px] text-indigo-300 font-black uppercase tracking-widest mb-1">Denay Wala</span>
                            <span className="font-bold truncate max-w-[80px]">{from?.displayName.split(' ')[0]}</span>
                          </div>
                          
                          <ArrowRight className="w-5 h-5 text-indigo-400 group-hover:translate-x-1 transition-transform" />

                          <div className="flex flex-col text-right">
                            <span className="text-[9px] text-indigo-300 font-black uppercase tracking-widest mb-1">Lenay Wala</span>
                            <span className="font-bold truncate max-w-[80px]">{to?.displayName.split(' ')[0]}</span>
                          </div>

                          <div className="ml-4 pl-4 border-l border-white/10 text-lg font-black tracking-tighter text-indigo-100">
                            {formatCurrency(s.amount)}
                          </div>
                        </div>
                      );
                    })
                  )}
                  {settlements.length > 4 && (
                    <button 
                      onClick={() => setShowSettlement(true)}
                      className="w-full text-center py-2 text-xs font-bold text-indigo-300 hover:text-white transition-colors"
                    >
                      + {settlements.length - 4} aur hisaab
                    </button>
                  )}
                </div>

                <Button 
                   onClick={() => setShowSettlement(true)}
                   className="w-full bg-white text-indigo-900 h-14 rounded-2xl font-black text-sm mt-8 hover:bg-indigo-50 shadow-xl"
                >
                  SETTLE KAREIN
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
        
        {/* Footer */}
        <footer className="mt-12 pt-8 border-t border-slate-200 text-center pb-8">
          <p className="text-slate-400 text-sm font-medium">
            © Shahnaz Memon 2026 • Hostel Khata
          </p>
        </footer>
      </main>

      {/* Floating Action Button - Mobile */}
      <div className="fixed bottom-6 right-6 sm:hidden z-40">
        <button
          onClick={() => setShowAddModal(true)}
          className="w-16 h-16 bg-indigo-600 text-white rounded-2xl shadow-2xl shadow-indigo-300 flex items-center justify-center transform active:scale-95 transition-all"
        >
          <Plus className="w-8 h-8" />
        </button>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAddModal && (
          <AddExpenseModal onClose={() => setShowAddModal(false)} />
        )}
        {showSettlement && (
          <SettlementModal 
            onClose={() => setShowSettlement(false)} 
            settlements={settlements} 
            users={users} 
            userBalances={userBalances}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-components ---

function ExpenseItem({ expense, users, idx, isOwn }: { expense: Expense, users: User[], idx: number, isOwn: boolean, key?: string }) {
  const payer = users.find(u => u.uid === expense.paidBy);
  const share = expense.amount / users.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.05 }}
      className="p-4 sm:p-6 flex items-center gap-4 hover:bg-slate-50 transition-all group border-l-4 border-transparent hover:border-indigo-500"
    >
      <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden shrink-0 border border-slate-200">
        <img src={payer?.photoURL || ''} alt="" className="w-full h-full object-cover" />
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
          <h4 className="font-bold text-slate-800 truncate text-sm sm:text-base">{expense.title}</h4>
          {isOwn && <span className="bg-emerald-100 text-emerald-700 text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0.5 rounded font-black uppercase tracking-widest whitespace-nowrap">Aapne Diye</span>}
        </div>
        <p className="text-[10px] sm:text-xs text-slate-400 font-medium">
          <span className="text-slate-600">{payer?.displayName?.split(' ')[0] || 'Unknown'}</span>
          <span className="mx-1">•</span>
          {format(new Date((expense.createdAt as any)?.seconds * 1000 || Date.now()), 'MMM d, h:mm a')}
        </p>
      </div>

      <div className="text-right shrink-0">
        <p className="text-base sm:text-lg font-black text-slate-800 font-mono tracking-tighter">{formatCurrency(expense.amount)}</p>
        <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest">
          {formatCurrency(share)} fi kas
        </p>
      </div>

      <button 
        onClick={() => {
          if (confirm('Kya aap yeh kharcha delete karna chahte hain?')) {
            ledgerService.deleteExpense(expense.id);
          }
        }}
        className="opacity-40 sm:opacity-0 group-hover:opacity-100 transition-opacity p-2 text-slate-300 hover:text-rose-500 rounded-lg shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

function AddExpenseModal({ onClose }: { onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ title: '', amount: '', description: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) return;
    
    setLoading(true);
    try {
      await ledgerService.addExpense(formData.title, parseFloat(formData.amount), formData.description);
      onClose();
    } catch (error) {
      alert('Kharcha save nahi ho saka');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl p-8 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-900">Naya Kharcha</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-50 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Kis cheez ka kharcha?</label>
            <input 
              required
              autoFocus
              placeholder="e.g. Chai, Samosay, Bill"
              className="w-full h-14 px-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Raqam (Rs.)</label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">Rs.</div>
              <input 
                required
                type="number"
                step="1"
                placeholder="0"
                className="w-full h-14 pl-12 pr-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-xl"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Mazeed Details (Optional)</label>
            <textarea 
              rows={2}
              placeholder="Kuch aur batana chahein..."
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="bg-indigo-50 p-4 rounded-2xl flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
              <Calculator className="w-5 h-5" />
            </div>
            <p className="text-xs text-indigo-700 font-medium">
              Yeh kharcha sab doston mein <b>barabar</b> bant diya jayega.
            </p>
          </div>

          <Button type="submit" isLoading={loading} className="w-full h-14 text-lg">
            Kharcha Add Karein
          </Button>
        </form>
      </motion.div>
    </div>
  );
}

function SettlementModal({ onClose, settlements, users, userBalances }: { onClose: () => void, settlements: Settlement[], users: User[], userBalances: UserBalance[] }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="relative w-full max-w-2xl bg-white rounded-3xl p-8 shadow-2xl max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-8 sticky top-0 bg-white z-10 py-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Munaasib Hisaab</h2>
            <p className="text-slate-500 text-sm">Payments kam karne ka behtareen tareeqa.</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-50 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Net Balances */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-4 opacity-50">Sabka Status</h3>
            <div className="space-y-4">
              {userBalances.map(bal => (
                <div key={bal.user.uid} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-3">
                    <img src={bal.user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-slate-200" />
                    <span className="font-semibold text-slate-900 truncate max-w-[100px]">{bal.user.displayName.split(' ')[0]}</span>
                  </div>
                  <span className={cn(
                    "font-bold",
                    bal.netAmount >= 0 ? "text-emerald-600" : "text-rose-500"
                  )}>
                    {bal.netAmount >= 0 ? '+' : ''}{formatCurrency(bal.netAmount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Settlement Transactions */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-4 opacity-50">Transaction Plan</h3>
            <div className="space-y-3">
              {settlements.length === 0 ? (
                <div className="bg-emerald-50 text-emerald-700 p-4 rounded-2xl text-center font-medium border border-emerald-100">
                  Sab barabar hai! 🎉
                </div>
              ) : (
                settlements.map((s, idx) => {
                  const from = users.find(u => u.uid === s.from);
                  const to = users.find(u => u.uid === s.to);
                  return (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-3"
                    >
                      <div className="text-center shrink-0">
                        <img src={from?.photoURL || ''} alt="" className="w-8 h-8 rounded-full mx-auto mb-1 border border-slate-200" />
                        <p className="text-[10px] font-bold text-slate-500 truncate w-14">{from?.displayName.split(' ')[0]}</p>
                      </div>
                      
                      <div className="flex-1 flex flex-col items-center gap-1">
                        <span className="text-sm font-black text-indigo-600">{formatCurrency(s.amount)}</span>
                        <div className="w-full flex items-center gap-1">
                          <div className="h-[1px] flex-1 bg-indigo-100" />
                          <ArrowRight className="w-3 h-3 text-indigo-400" />
                          <div className="h-[1px] flex-1 bg-indigo-100" />
                        </div>
                      </div>

                      <div className="text-center shrink-0">
                        <img src={to?.photoURL || ''} alt="" className="w-8 h-8 rounded-full mx-auto mb-1 border border-slate-200" />
                        <p className="text-[10px] font-bold text-slate-500 truncate w-14">{to?.displayName.split(' ')[0]}</p>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
            
            {settlements.length > 0 && (
              <div className="mt-6 p-4 rounded-2xl bg-indigo-50 text-indigo-700 text-xs font-medium border border-indigo-100">
                Tip: Paisay bachanay ke liye yeh plan best hai.
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
