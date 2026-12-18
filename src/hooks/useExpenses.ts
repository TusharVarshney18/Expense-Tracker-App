import { useCallback, useEffect, useRef, useState } from 'react';

import { supabase } from '@/lib/supabase';
import {
  cacheExpenses,
  deleteLocalExpense,
  getLocalExpenses,
  upsertLocalExpense
} from '@/lib/db';
import { useAuth } from '@/context/AuthProvider';
import type { Expense } from '@/types';
import { removeReceiptObject } from '@/lib/receipts';

export interface NewExpenseInput {
  amount: number;
  category: string;
  note?: string | null;
  receiptUri?: string | null;
  receiptMimeType?: string | null;
  spentAt?: string;
}

const RECEIPT_TYPES: Record<string, { contentType: string; extension: string }> = {
  'image/jpeg': { contentType: 'image/jpeg', extension: 'jpg' },
  'image/jpg': { contentType: 'image/jpeg', extension: 'jpg' },
  'image/png': { contentType: 'image/png', extension: 'png' },
  'image/webp': { contentType: 'image/webp', extension: 'webp' },
  'image/heic': { contentType: 'image/heic', extension: 'heic' },
  'image/heif': { contentType: 'image/heif', extension: 'heif' }
};

function receiptTypeFor(mimeType?: string | null): { contentType: string; extension: string } {
  const normalized = (mimeType ?? '').trim().toLowerCase();
  return RECEIPT_TYPES[normalized] ?? RECEIPT_TYPES['image/jpeg'];
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = typeof error.message === 'string' ? error.message : null;
    const code =
      'code' in error && typeof error.code === 'string' ? error.code : null;
    return [code, message].filter(Boolean).join(': ') || 'Failed to load expenses.';
  }
  return 'Failed to load expenses.';
}

function toWriteError(error: unknown, fallback: string): Error {
  const message = getErrorMessage(error);
  if (/network request failed|failed to fetch|networkerror|load failed/i.test(message)) {
    return new Error("You're offline. Connect to the internet to make changes.");
  }
  if (error instanceof Error) return error;
  return new Error(message || fallback);
}

export function useExpenses({ loadOnMount = true }: { loadOnMount?: boolean } = {}) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesForUserId, setExpensesForUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const loadRequestId = useRef(0);

  const load = useCallback(async () => {
    if (!userId) {
      loadRequestId.current += 1;
      setExpenses([]);
      setExpensesForUserId(null);
      setLoading(false);
      setError(null);
      return;
    }
    const requestId = ++loadRequestId.current;
    // Keep any already-loaded rows visible while refreshing so the screen does
    // not flash empty on every focus.
    setExpensesForUserId(userId);
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from('personal_expenses')
        .select('*')
        .order('spent_at', { ascending: false })
        .order('created_at', { ascending: false });
      if (fetchError) throw fetchError;
      if (requestId !== loadRequestId.current) return;

      const rows = (data as Expense[]) ?? [];
      setExpenses(rows);
      // Keep the disposable cache current without holding the screen in its
      // loading state while SQLite writes every expense one by one.
      void cacheExpenses(userId, rows).catch((cacheError) => {
        console.warn('Could not update the offline expense cache.', cacheError);
      });
    } catch (err) {
      if (requestId !== loadRequestId.current) return;
      // Fall back to the offline cache when the network is unavailable.
      setError(getErrorMessage(err));
      try {
        const cached = await getLocalExpenses(userId);
        if (requestId !== loadRequestId.current) return;
        setExpenses(cached);
      } catch (cacheError) {
        console.warn('Could not read the offline expense cache.', cacheError);
        setExpenses([]);
      }
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!loadOnMount) return;
    // This effect starts an async data load; the state updates belong to that request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load, loadOnMount]);

  // Any completed mutation wins over an older in-flight refresh.
  const cancelPendingLoad = useCallback(() => {
    loadRequestId.current += 1;
    setLoading(false);
  }, []);

  const addExpense = useCallback(
    async (input: NewExpenseInput): Promise<Expense> => {
      if (!userId) throw new Error('Not signed in.');

      let receiptUrl: string | null = null;

      if (input.receiptUri) {
        const { contentType, extension } = receiptTypeFor(input.receiptMimeType);
        try {
          const response = await fetch(input.receiptUri);
          const arrayBuffer = await response.arrayBuffer();
          const path = `${userId}/${Date.now()}.${extension}`;
          const { error: uploadError } = await supabase.storage
            .from('receipts')
            .upload(path, arrayBuffer, {
              contentType,
              upsert: false
            });
          if (uploadError) throw uploadError;
          receiptUrl = path;
        } catch (uploadErr) {
          console.warn('Could not upload the receipt.', uploadErr);
          throw new Error(
            "Could not upload the receipt. Check your connection, or remove the receipt and try again."
          );
        }
      }

      const { data, error: insertError } = await supabase
        .from('personal_expenses')
        .insert({
          user_id: userId,
          amount: input.amount,
          category: input.category,
          note: input.note ?? null,
          receipt_url: receiptUrl,
          spent_at: input.spentAt ?? new Date().toISOString().slice(0, 10)
        })
        .select()
        .single();

      if (insertError) {
        // Do not leave an uploaded receipt orphaned when the expense insert fails.
        if (receiptUrl) {
          void removeReceiptObject(userId, receiptUrl).catch((cleanupError) => {
            console.warn('Could not clean up the orphaned receipt.', cleanupError);
          });
        }
        throw toWriteError(insertError, 'Could not save expense.');
      }
      const created = data as Expense;

      cancelPendingLoad();
      setExpenses((prev) => [created, ...prev]);
      void upsertLocalExpense(created).catch((cacheError) => {
        console.warn('Could not add the expense to the offline cache.', cacheError);
      });
      return created;
    },
    [cancelPendingLoad, userId]
  );

  const removeExpense = useCallback(async (id: string) => {
    if (!userId) throw new Error('Not signed in.');
    const { data: expense, error: deleteError } = await supabase
      .from('personal_expenses')
      .delete()
      .eq('id', id)
      .select('receipt_url')
      .maybeSingle();
    if (deleteError) throw toWriteError(deleteError, 'Could not delete expense.');
    if (!expense) throw new Error('Expense not found.');

    cancelPendingLoad();
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    void deleteLocalExpense(id).catch((cacheError) => {
      console.warn('Could not remove the expense from the offline cache.', cacheError);
    });
    if (expense.receipt_url) {
      void removeReceiptObject(userId, expense.receipt_url).catch((receiptError) => {
        console.warn('Could not remove the expense receipt.', receiptError);
      });
    }
  }, [cancelPendingLoad, userId]);

  const updateExpense = useCallback(async (
    id: string,
    input: Pick<NewExpenseInput, 'amount' | 'category' | 'note'>
  ): Promise<Expense> => {
    if (!userId) throw new Error('Not signed in.');
    const { data, error: updateError } = await supabase
      .from('personal_expenses')
      .update({
        amount: input.amount,
        category: input.category,
        note: input.note ?? null
      })
      .eq('id', id)
      .select()
      .single();
    if (updateError) throw toWriteError(updateError, 'Could not update expense.');

    const updated = data as Expense;
    cancelPendingLoad();
    setExpenses((prev) => prev.map((expense) => expense.id === id ? updated : expense));
    void upsertLocalExpense(updated).catch((cacheError) => {
      console.warn('Could not update the expense in the offline cache.', cacheError);
    });
    return updated;
  }, [cancelPendingLoad, userId]);

  const visibleExpenses = expensesForUserId === userId ? expenses : [];

  return {
    expenses: visibleExpenses,
    loading,
    error,
    reload: load,
    addExpense,
    removeExpense,
    updateExpense
  };
}
