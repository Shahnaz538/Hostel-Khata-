import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  onSnapshot,
  setDoc,
  getDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Expense, User, Settlement, UserBalance } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const ledgerService = {
  // --- User Operations ---
  async syncUser(firebaseUser: any) {
    const userDocRef = doc(db, 'users', firebaseUser.uid);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      const newUser: User = {
        uid: firebaseUser.uid,
        displayName: firebaseUser.displayName || 'Anonymous',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || '',
        joinedAt: new Date().toISOString(),
      };
      
      try {
        await setDoc(userDocRef, {
          ...newUser,
          joinedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    }
  },

  // --- Expense Operations ---
  async addExpense(title: string, amount: number, description: string = '') {
    if (!auth.currentUser) throw new Error('Not authenticated');
    
    const path = 'expenses';
    try {
      await addDoc(collection(db, path), {
        title,
        amount,
        description,
        paidBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async deleteExpense(id: string) {
    const path = `expenses/${id}`;
    try {
      await deleteDoc(doc(db, 'expenses', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  // --- Real-time Listeners ---
  subscribeToExpenses(callback: (expenses: Expense[]) => void) {
    const q = query(collection(db, 'expenses'), orderBy('createdAt', 'desc'));
    return onSnapshot(q, (snapshot) => {
      const expenses = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Expense[];
      callback(expenses);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'expenses'));
  },

  subscribeToUsers(callback: (users: User[]) => void) {
    const q = query(collection(db, 'users'));
    return onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map(doc => ({
        ...doc.data()
      })) as User[];
      callback(users);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'users'));
  },

  // --- Settlement Logic (Minimum Cash Flow Algorithm) ---
  calculateSettlements(expenses: Expense[], users: User[]): { settlements: Settlement[], userBalances: UserBalance[] } {
    if (users.length === 0) return { settlements: [], userBalances: [] };

    // 1. Calculate net balance for each user
    const netBalances: Record<string, number> = {};
    users.forEach(u => netBalances[u.uid] = 0);

    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
    const sharePerPerson = totalExpense / users.length;

    expenses.forEach(e => {
      // Credit the payer
      netBalances[e.paidBy] += e.amount;
    });

    // Subtract share from everyone (since it's a equal split among all users)
    users.forEach(u => {
      netBalances[u.uid] -= sharePerPerson;
    });

    // Prepare balances for return
    const userBalances: UserBalance[] = users.map(u => ({
      user: u,
      netAmount: netBalances[u.uid]
    })).sort((a, b) => b.netAmount - a.netAmount);

    // 2. Minimum Cash Flow Algorithm
    const settlements: Settlement[] = [];
    
    // Create copies to manipulate
    const debtors = users
      .filter(u => netBalances[u.uid] < -0.01)
      .map(u => ({ uid: u.uid, amount: -netBalances[u.uid] }))
      .sort((a, b) => b.amount - a.amount);
      
    const creditors = users
      .filter(u => netBalances[u.uid] > 0.01)
      .map(u => ({ uid: u.uid, amount: netBalances[u.uid] }))
      .sort((a, b) => b.amount - a.amount);

    let dIdx = 0;
    let cIdx = 0;

    while (dIdx < debtors.length && cIdx < creditors.length) {
      const debtor = debtors[dIdx];
      const creditor = creditors[cIdx];
      const payment = Math.min(debtor.amount, creditor.amount);

      settlements.push({
        from: debtor.uid,
        to: creditor.uid,
        amount: Number(payment.toFixed(2))
      });

      debtor.amount -= payment;
      creditor.amount -= payment;

      if (debtor.amount < 0.01) dIdx++;
      if (creditor.amount < 0.01) cIdx++;
    }

    return { settlements, userBalances };
  }
};
