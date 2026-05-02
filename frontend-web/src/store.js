import { create } from "zustand";

function readJson(key) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch (_error) {
    localStorage.removeItem(key);
    return null;
  }
}

const storedUser = readJson("smartGrocery.user");
const storedHousehold = readJson("smartGrocery.household");
const storedHouseholds = readJson("smartGrocery.households");
const storedTempItems = readJson("smartGrocery.tempItems");
const storedListId = localStorage.getItem("smartGrocery.listId");

export const useAppStore = create((set, get) => ({
  currentUser: storedUser,
  currentHousehold: storedHousehold,
  households: storedHouseholds || [],
  listId: storedListId || null,
  items: storedHousehold?.temporary ? storedTempItems || [] : [],
  historyLog: [],
  offline: false,
  setUser: (user) => {
    if (user) localStorage.setItem("smartGrocery.user", JSON.stringify(user));
    else localStorage.removeItem("smartGrocery.user");
    set({ currentUser: user });
  },
  setHousehold: (household, listId) => {
    if (household) localStorage.setItem("smartGrocery.household", JSON.stringify(household));
    if (listId) localStorage.setItem("smartGrocery.listId", listId);
    set({ currentHousehold: household, listId, items: [], historyLog: [] });
  },
  startTemporaryList: () => {
    const household = { householdId: "temporary", name: "Temporary List", temporary: true };
    const tempItems = storedTempItems || [];
    localStorage.setItem("smartGrocery.household", JSON.stringify(household));
    localStorage.setItem("smartGrocery.listId", "temporary");
    set({ currentHousehold: household, listId: "temporary", items: tempItems, historyLog: [] });
  },
  setListId: (listId) => {
    localStorage.setItem("smartGrocery.listId", listId);
    set({ listId, items: [], historyLog: [] });
  },
  setHouseholds: (households) => {
    localStorage.setItem("smartGrocery.households", JSON.stringify(households));
    set({ households });
  },
  clearHouseholdSelection: () => {
    localStorage.removeItem("smartGrocery.household");
    localStorage.removeItem("smartGrocery.listId");
    set({ currentHousehold: null, listId: null, items: [], historyLog: [] });
  },
  setItems: (items) => {
    if (get().currentHousehold?.temporary) {
      localStorage.setItem("smartGrocery.tempItems", JSON.stringify(items));
    }
    set({ items });
  },
  upsertItem: (item) => set((state) => {
    const exists = state.items.some((current) => current.itemId === item.itemId);
    if (item.deletedAt) {
      const nextItems = state.items.filter((current) => current.itemId !== item.itemId);
      if (state.currentHousehold?.temporary) {
        localStorage.setItem("smartGrocery.tempItems", JSON.stringify(nextItems));
      }
      return { items: nextItems };
    }
    const nextItems = exists
      ? state.items.map((current) => current.itemId === item.itemId ? item : current)
      : [...state.items, item];
    if (state.currentHousehold?.temporary) {
      localStorage.setItem("smartGrocery.tempItems", JSON.stringify(nextItems));
    }
    return { items: nextItems };
  }),
  setHistory: (historyLog) => set({ historyLog }),
  setOffline: (offline) => set({ offline }),
  logout: () => {
    localStorage.removeItem("smartGrocery.token");
    localStorage.removeItem("smartGrocery.user");
    localStorage.removeItem("smartGrocery.household");
    localStorage.removeItem("smartGrocery.households");
    localStorage.removeItem("smartGrocery.listId");
    set({ currentUser: null, currentHousehold: null, households: [], listId: null, items: [], historyLog: [] });
  }
}));
