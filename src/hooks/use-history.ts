import { useState, useEffect } from 'react';
import { AppResult } from '@/lib/types';

export interface HistoryItem {
  id: string;
  timestamp: number;
  input: string;
  result: AppResult;
  qualityScore: number;
  imageType: string;
  favorite: boolean;
  title?: string;
}

const STORAGE_KEY = 'blogsmith_history';
const MAX_ITEMS = 50;

// Add polyfill for crypto.randomUUID if not available
if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'undefined') {
  (crypto as any).randomUUID = function() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };
}

export function useHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const saveToStorage = (items: HistoryItem[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    setHistory(items);
  };

  const addToHistory = (
    input: string,
    result: AppResult,
    imageType: string,
    qualityScore: number = 0
  ) => {
    const newItem: HistoryItem = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      input,
      result,
      qualityScore,
      imageType,
      favorite: false,
      title: input.slice(0, 30) + (input.length > 30 ? '...' : '')
    };

    setHistory(prev => {
      const updated = [newItem, ...prev].slice(0, MAX_ITEMS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const toggleFavorite = (id: string) => {
    const updated = history.map(item =>
      item.id === id ? { ...item, favorite: !item.favorite } : item
    );
    saveToStorage(updated);
  };

  const clearHistory = () => {
    saveToStorage([]);
  };

  const deleteItem = (id: string) => {
    const updated = history.filter(item => item.id !== id);
    saveToStorage(updated);
  };

  return {
    history,
    addToHistory,
    toggleFavorite,
    clearHistory,
    deleteItem
  };
}