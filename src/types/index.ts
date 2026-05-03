export interface User {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  joinedAt: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  paidBy: string; // uid
  createdAt: string;
  description?: string;
}

export interface Settlement {
  from: string; // uid
  to: string; // uid
  amount: number;
}

export interface UserBalance {
  user: User;
  netAmount: number;
}
