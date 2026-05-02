import React, { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Check, Clipboard, History, Home, Leaf, LogOut, Pencil, Plus, RefreshCw, RotateCcw, Search, ShoppingCart, Trash2, User } from "lucide-react";
import { useAppStore } from "./store";
import { authService } from "./services/authService";
import { householdService } from "./services/householdService";
import { itemService } from "./services/itemService";
import { historyService } from "./services/historyService";
import { connectSocket, disconnectSocket } from "./services/socketService";
import { getErrorMessage } from "./services/api";

const categories = ["Produce", "Dairy", "Bakery", "Cleaning", "Other"];
const quantityUnits = ["items", "packs", "kg", "g", "liters", "ml", "bottles", "cans", "boxes"];
const repeatIntervals = [
  { value: "none", label: "One time" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" }
];

function statusLabel(status) {
  if (status === "needed") return "Need it";
  if (status === "picked") return "Have it";
  return "Have it";
}

function displayStatus(status) {
  return status === "needed" ? "needed" : "picked";
}

function repeatIntervalForItem(item) {
  if (item?.repeatInterval) return item.repeatInterval;
  return item?.repeatInFutureLists === 0 || item?.repeatInFutureLists === false ? "none" : "weekly";
}

function repeatLabel(item) {
  const repeatInterval = repeatIntervalForItem(item);
  if (repeatInterval === "weekly") return "Weekly";
  if (repeatInterval === "monthly") return "Monthly";
  return "One-time";
}

function groupItemsByCategory(sectionItems) {
  const groups = new Map();
  for (const item of sectionItems) {
    const category = item.category || "Uncategorized";
    if (!groups.has(category)) {
      groups.set(category, []);
    }
    groups.get(category).push(item);
  }

  const categoryRank = (category) => {
    const index = categories.indexOf(category);
    return index === -1 ? categories.length : index;
  };

  return Array.from(groups.entries())
    .sort(([a], [b]) => categoryRank(a) - categoryRank(b) || a.localeCompare(b))
    .map(([category, categoryItems]) => ({
      category,
      items: categoryItems.sort((a, b) => a.name.localeCompare(b.name))
    }));
}

function splitQuantity(quantity) {
  if (!quantity) return { amount: "", unit: "items" };
  const [amount, ...unitParts] = String(quantity).split(" ");
  return {
    amount: /^\d+(\.\d+)?$/.test(amount) ? amount : "",
    unit: unitParts.join(" ") || "items"
  };
}

function Protected({ children }) {
  return localStorage.getItem("smartGrocery.token") ? children : <Navigate to="/login" replace />;
}

function HouseholdRequired({ children }) {
  const { currentHousehold, listId } = useAppStore();
  return currentHousehold?.temporary || (currentHousehold?.householdId && listId) ? children : <Navigate to="/household" replace />;
}

function Field({ label, error, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
      {error && <small>{error}</small>}
    </label>
  );
}

function TextAreaField({ label, error, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <textarea {...props} />
      {error && <small>{error}</small>}
    </label>
  );
}

function Shell({ children }) {
  const navigate = useNavigate();
  const { currentUser, currentHousehold, offline, logout, clearHouseholdSelection } = useAppStore();
  const hasHousehold = Boolean(currentHousehold?.householdId);
  const isTemporary = Boolean(currentHousehold?.temporary);

  function handleLogout() {
    disconnectSocket();
    logout();
    navigate("/login");
  }

  function switchHousehold() {
    clearHouseholdSelection();
    navigate("/households");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to={hasHousehold ? "/dashboard" : "/household"}>
          <Leaf size={28} />
          <span>Smart Grocery</span>
        </Link>
        <nav>
          {!hasHousehold && <Link to="/household"><Clipboard size={18} /> Setup</Link>}
          {hasHousehold && !isTemporary && <Link to="/dashboard"><ShoppingCart size={18} /> Dashboard</Link>}
          {hasHousehold && <button className="nav-button" onClick={switchHousehold}><Clipboard size={18} /> Switch Household</button>}
          <Link to={hasHousehold ? "/list" : "/household"}><Home size={18} /> List</Link>
          {!isTemporary && <Link to={hasHousehold ? "/history" : "/household"}><History size={18} /> History</Link>}
          <Link to="/profile"><User size={18} /> Profile</Link>
        </nav>
        <div className="sidebar-footer">
          {offline && <span className="offline">Offline</span>}
          <strong>{currentHousehold?.name || "No household"}</strong>
          <span>{currentUser?.name}</span>
          <button className="ghost danger" onClick={handleLogout}><LogOut size={18} /> Logout</button>
        </div>
      </aside>
      <main>{children}</main>
    </div>
  );
}

function Landing() {
  return (
    <section className="landing">
      <div className="landing-copy">
        <Leaf size={56} />
        <h1>Smart Grocery</h1>
        <p>One shared list for the whole household, with real-time updates and clean item tracking.</p>
        <div className="actions">
          <Link className="button primary" to="/register">Get Started</Link>
          <Link className="button secondary" to="/login">Login</Link>
        </div>
      </div>
    </section>
  );
}

function AuthScreen({ mode }) {
  const navigate = useNavigate();
  const setUser = useAppStore((state) => state.setUser);
  const setHouseholds = useAppStore((state) => state.setHouseholds);
  const setHousehold = useAppStore((state) => state.setHousehold);
  const clearHouseholdSelection = useAppStore((state) => state.clearHouseholdSelection);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = isRegister ? await authService.register(form) : await authService.login(form);
      localStorage.setItem("smartGrocery.token", data.token);
      setUser({ userId: data.userId, name: data.name || form.name, email: form.email });
      const households = await householdService.mine();
      setHouseholds(households);
      if (households.length === 1) {
        const household = households[0];
        setHousehold(household, household.listId);
        navigate("/dashboard");
      } else {
        clearHouseholdSelection();
        navigate(households.length > 1 ? "/households" : "/household");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="panel auth-panel" onSubmit={submit}>
        <Leaf size={36} />
        <h1>{isRegister ? "Create account" : "Welcome back"}</h1>
        {isRegister && <Field label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={error && !form.name ? "Name is required" : ""} />}
        <Field label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="form-error">{error}</p>}
        <button className="primary" disabled={loading}>{loading ? "Working..." : isRegister ? "Register" : "Login"}</button>
        <p>{isRegister ? "Already have an account?" : "Need an account?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Login" : "Register"}</Link></p>
      </form>
    </div>
  );
}

function HouseholdSetup() {
  const navigate = useNavigate();
  const startTemporaryList = useAppStore((state) => state.startTemporaryList);

  function openTemporaryList() {
    startTemporaryList();
    navigate("/list");
  }

  return (
    <Shell>
      <section className="page narrow">
        <h1>Household setup</h1>
        <p className="muted">Create a household or join one before opening the shared list or history.</p>
        <div className="actions left-actions">
          <Link className="button secondary" to="/households">Choose Existing Household</Link>
        </div>
        <div className="choice-grid">
          <button className="choice-card" onClick={openTemporaryList}>
            <ShoppingCart size={32} />
            <h2>Use Temporary List</h2>
            <p>Shop without creating or joining a household. This list stays only on this browser.</p>
          </button>
          <Link className="choice-card" to="/household/create">
            <Home size={32} />
            <h2>Create New Household</h2>
            <p>Start a shared grocery space and invite family or roommates.</p>
          </Link>
          <Link className="choice-card" to="/household/join">
            <Clipboard size={32} />
            <h2>Join with Code</h2>
            <p>Enter the household invite code to share an existing list.</p>
          </Link>
        </div>
      </section>
    </Shell>
  );
}

function HouseholdSelectScreen() {
  const navigate = useNavigate();
  const { households, setHouseholds, setHousehold, clearHouseholdSelection } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadHouseholds() {
    setLoading(true);
    try {
      const data = await householdService.mine();
      setHouseholds(data);
      setError("");
      if (data.length === 0) {
        navigate("/household");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHouseholds();
  }, []);

  function chooseHousehold(household) {
    setHousehold(household, household.listId);
    navigate("/dashboard");
  }

  async function deleteHousehold(event, household) {
    event.stopPropagation();
    if (!window.confirm(`Delete ${household.name}? This removes its lists, items, and history.`)) return;

    try {
      await householdService.remove(household.householdId);
      const latest = await householdService.mine();
      setHouseholds(latest);
      clearHouseholdSelection();
      if (latest.length === 0) {
        navigate("/household");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Shell>
      <section className="page">
        <div className="page-header">
          <div>
            <h1>Choose Household</h1>
            <p>Select the household you want to work in, or create/join another one.</p>
          </div>
          <div className="header-actions">
            <Link className="button secondary" to="/household/create">Create</Link>
            <Link className="button secondary" to="/household/join">Join</Link>
          </div>
        </div>
        {loading && <p className="muted">Loading households...</p>}
        {error && <p className="form-error">{error}</p>}
        <div className="household-grid">
          {households.map((household) => (
            <button className="household-card" key={household.householdId} onClick={() => chooseHousehold(household)}>
              <Home size={28} />
              <strong>{household.name}</strong>
              <span>{household.role} - invite {household.inviteCode}</span>
              {household.role === "admin" && (
                <span
                  className="delete-household-action"
                  role="button"
                  tabIndex="0"
                  onClick={(event) => deleteHousehold(event, household)}
                >
                  Delete Household
                </span>
              )}
            </button>
          ))}
        </div>
      </section>
    </Shell>
  );
}

function HouseholdForm({ mode }) {
  const navigate = useNavigate();
  const setHousehold = useAppStore((state) => state.setHousehold);
  const setHouseholds = useAppStore((state) => state.setHouseholds);
  const [value, setValue] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isCreate = mode === "create";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = isCreate
        ? await householdService.create({ name: value })
        : await householdService.join({ inviteCode: value.toUpperCase() });
      const household = { householdId: data.householdId, name: isCreate ? value : "Joined Household", inviteCode: data.inviteCode };
      const latestHouseholds = await householdService.mine().catch(() => []);
      const selectedHousehold = latestHouseholds.find((current) => current.householdId === data.householdId) || household;
      setHousehold(selectedHousehold, data.listId);
      setHouseholds(latestHouseholds);
      setResult(data);
      if (!isCreate) navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Shell>
      <section className="page narrow">
        <form className="panel" onSubmit={submit}>
          <h1>{isCreate ? "Create household" : "Join household"}</h1>
          <Field
            label={isCreate ? "Household name" : "Invite code"}
            value={value}
            maxLength={isCreate ? 100 : 20}
            onChange={(e) => setValue(isCreate ? e.target.value : e.target.value.toUpperCase())}
          />
          {error && <p className="form-error">{error}</p>}
          <button className="primary" disabled={loading}>{loading ? "Working..." : isCreate ? "Create" : "Join"}</button>
          {result?.inviteCode && (
            <div className="invite-box">
              <span>Invite code</span>
              <strong>{result.inviteCode}</strong>
              <button type="button" className="secondary" onClick={() => navigator.clipboard.writeText(result.inviteCode)}>Copy</button>
              <Link className="button primary" to="/dashboard">Open Dashboard</Link>
            </div>
          )}
        </form>
      </section>
    </Shell>
  );
}

function DashboardScreen() {
  const { listId, currentHousehold, items, setItems, historyLog, setHistory, setListId } = useAppStore();
  const navigate = useNavigate();
  const { clearHouseholdSelection, setHouseholds } = useAppStore();
  const [members, setMembers] = useState([]);
  const [shoppingLists, setShoppingLists] = useState([]);
  const [newListTitle, setNewListTitle] = useState("Weekly List");
  const [copyFromListId, setCopyFromListId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const [listItems, householdDetails, history, lists] = await Promise.all([
          itemService.list(listId),
          householdService.get(currentHousehold.householdId),
          historyService.list(listId),
          householdService.lists(currentHousehold.householdId)
        ]);
        setItems(listItems);
        setMembers(householdDetails.members || []);
        setHistory(history);
        setShoppingLists(lists);
        setError("");
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [listId, currentHousehold?.householdId]);

  const counts = {
    needed: items.filter((item) => displayStatus(item.status) === "needed").length,
    have: items.filter((item) => displayStatus(item.status) === "picked").length,
    total: items.length
  };

  async function createNewList(event) {
    event.preventDefault();
    try {
      const data = await householdService.createList(currentHousehold.householdId, {
        title: newListTitle,
        copyFromListId: copyFromListId || null
      });
      setListId(data.listId);
      setItems([]);
      setHistory([]);
      setShoppingLists(await householdService.lists(currentHousehold.householdId));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function activateList(nextListId) {
    try {
      await householdService.activateList(nextListId);
      setListId(nextListId);
      setShoppingLists(await householdService.lists(currentHousehold.householdId));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function deleteList(targetList) {
    if (!window.confirm(`Delete ${targetList.title}? This removes the list and its items/history.`)) return;

    try {
      const result = await householdService.deleteList(targetList.listId);
      if (targetList.listId === listId && result.activeListId) {
        setListId(result.activeListId);
      }
      setShoppingLists(await householdService.lists(currentHousehold.householdId));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function deleteCurrentHousehold() {
    if (!window.confirm(`Delete ${currentHousehold.name}? This removes its lists, items, history, and members.`)) return;

    try {
      await householdService.remove(currentHousehold.householdId);
      const households = await householdService.mine();
      setHouseholds(households);
      clearHouseholdSelection();
      navigate(households.length > 0 ? "/households" : "/household");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Shell>
      <section className="page">
        <div className="page-header">
          <div>
            <h1>Household Dashboard</h1>
            <p>{currentHousehold?.name} grocery activity at a glance.</p>
          </div>
          <Link className="button primary" to="/list"><ShoppingCart size={18} /> Start Shopping</Link>
        </div>
        {error && <p className="form-error">{error}</p>}
        {loading && <p className="status-message">Loading dashboard...</p>}
        <div className="stats-grid">
          <StatCard label="Needed" value={counts.needed} />
          <StatCard label="Have It" value={counts.have} />
          <StatCard label="Total Items" value={counts.total} />
          <StatCard label="Members" value={members.length} />
        </div>
        <div className="dashboard-grid">
          <section className="panel">
            <h2>Invite Code</h2>
            <p className="invite-code">{currentHousehold?.inviteCode || "Unavailable after joining"}</p>
            {currentHousehold?.inviteCode && (
              <button className="secondary" onClick={() => navigator.clipboard.writeText(currentHousehold.inviteCode)}>Copy Invite Code</button>
            )}
            {currentHousehold?.role === "admin" && (
              <button className="ghost danger dashboard-danger" onClick={deleteCurrentHousehold}>Delete Household</button>
            )}
          </section>
          <section className="panel">
            <h2>Recent Activity</h2>
            {!loading && historyLog.slice(0, 5).length === 0 && <p className="muted">No activity yet. Item changes will appear here.</p>}
            {historyLog.slice(0, 5).map((entry) => (
              <div className="mini-row" key={entry.historyId}>
                <strong>{entry.itemName}</strong>
                <span>{entry.action} by {entry.memberName}</span>
              </div>
            ))}
          </section>
        </div>
        <section className="panel list-manager">
          <h2>Shopping Lists</h2>
          <form className="new-list-form" onSubmit={createNewList}>
            <Field label="New list title" value={newListTitle} onChange={(event) => setNewListTitle(event.target.value)} />
            <label className="field">
              <span>Copy items from</span>
              <select value={copyFromListId} onChange={(event) => setCopyFromListId(event.target.value)}>
                <option value="">Start empty</option>
                {shoppingLists.map((list) => (
                  <option key={list.listId} value={list.listId}>{list.title} - {new Date(list.lastUpdated).toLocaleDateString()}</option>
                ))}
              </select>
            </label>
            <button className="primary">Create New List</button>
          </form>
          <div className="shopping-list-grid">
            {!loading && shoppingLists.length === 0 && <p className="muted">No shopping lists yet. Create one to start shopping.</p>}
            {shoppingLists.map((list) => (
              <article className={`shopping-list-card ${list.listId === listId ? "active-list" : ""}`} key={list.listId}>
                <div>
                  <strong>{list.title}</strong>
                  <span>{list.isActive ? "Active" : "Archived"} - {new Date(list.lastUpdated).toLocaleString()}</span>
                  <small>{list.itemCount || 0} items, {list.neededCount || 0} needed, {list.haveCount || 0} have it</small>
                </div>
                <div className="row-actions">
                  {list.listId !== listId && <button className="secondary" onClick={() => activateList(list.listId)}>Open</button>}
                  <button className="ghost danger" onClick={() => deleteList(list)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </Shell>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ListScreen() {
  const navigate = useNavigate();
  const { listId, currentHousehold, items, setItems, upsertItem, setOffline, setListId } = useAppStore();
  const isTemporary = Boolean(currentHousehold?.temporary);
  const [filters, setFilters] = useState({ status: "", category: "", q: "" });
  const [showAdd, setShowAdd] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [removedItems, setRemovedItems] = useState([]);
  const [showRemoved, setShowRemoved] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadItems() {
    if (!listId) return;
    if (isTemporary) return;
    setLoading(true);
    try {
      const cleaned = Object.fromEntries(Object.entries(filters).map(([key, value]) => [key, String(value).trim()]).filter(([, value]) => value));
      setItems(await itemService.list(listId, cleaned));
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadRemovedItems() {
    if (!listId) return;
    if (isTemporary) return;
    try {
      setRemovedItems(await itemService.removed(listId));
      setShowRemoved(true);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  useEffect(() => {
    loadItems();
  }, [listId, filters.status, filters.category, filters.q]);

  useEffect(() => {
    if (isTemporary) return undefined;
    const token = localStorage.getItem("smartGrocery.token");
    const socket = connectSocket({
      token,
      householdId: currentHousehold?.householdId,
      onListUpdated: upsertItem,
      onOfflineChange: setOffline
    });
    return () => socket?.disconnect();
  }, [currentHousehold?.householdId, isTemporary]);

  const separatedItems = useMemo(() => {
    return {
      needed: groupItemsByCategory(items.filter((item) => displayStatus(item.status) === "needed")),
      picked: groupItemsByCategory(items.filter((item) => displayStatus(item.status) === "picked"))
    };
  }, [items]);

  async function advanceStatus(item) {
    const next = displayStatus(item.status) === "needed" ? "picked" : "needed";
    if (isTemporary) {
      upsertItem({ ...item, status: next, updatedAt: new Date().toISOString() });
      return;
    }
    const data = await itemService.updateStatus(item.itemId, next);
    upsertItem(data.item);
  }

  async function removeItem(item) {
    if (!window.confirm(`Remove ${item.name}?`)) return;
    if (isTemporary) {
      setItems(items.filter((current) => current.itemId !== item.itemId));
      return;
    }
    await itemService.remove(item.itemId);
    setItems(items.filter((current) => current.itemId !== item.itemId));
    loadRemovedItems();
  }

  async function restoreItem(item) {
    const data = await itemService.restore(item.itemId);
    upsertItem(data.item);
    setRemovedItems(removedItems.filter((current) => current.itemId !== item.itemId));
  }

  async function finishShopping() {
    if (isTemporary) {
      const nextItems = items
        .filter((item) => repeatIntervalForItem(item) !== "none")
        .map((item) => ({ ...item, status: "needed", updatedAt: new Date().toISOString() }));
      setItems(nextItems);
      return;
    }
    try {
      const data = await householdService.finishList(listId);
      setListId(data.listId);
      navigate("/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  const canFinishShopping = items.length > 0 && items.every((item) => displayStatus(item.status) === "picked");

  return (
    <Shell>
      <section className="page">
        <div className="page-header">
          <div>
            <h1>Shared List</h1>
            <p>{isTemporary ? "Temporary browser-only list" : currentHousehold?.name || "Create or join a household to start."} - tap an item status when you have it.</p>
          </div>
          <div className="header-actions">
            <button className="primary" onClick={finishShopping} disabled={!canFinishShopping}>
              <Check size={18} /> Finish Shopping
            </button>
            {!isTemporary && <button className="secondary" onClick={loadRemovedItems}><RotateCcw size={18} /> Removed</button>}
            <button className="icon-button" onClick={loadItems} title="Refresh"><RefreshCw size={20} /></button>
          </div>
        </div>
        <div className="filters">
          <Search size={18} />
          <input
            aria-label="Search grocery items"
            placeholder="Search item name"
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All statuses</option>
            <option value="needed">Need it</option>
            <option value="picked">Have it</option>
          </select>
          <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
          {(filters.q || filters.status || filters.category) && (
            <button className="secondary" onClick={() => setFilters({ status: "", category: "", q: "" })}>Clear</button>
          )}
        </div>
        {error && <p className="form-error">{error}</p>}
        {loading && <p className="muted">Loading list...</p>}
        {!loading && items.length === 0 && (
          <EmptyState
            title={filters.q || filters.status || filters.category ? "No matching items" : "No groceries yet"}
            message={filters.q || filters.status || filters.category ? "Try clearing the search or changing the filters." : "Add the first item for your household."}
          />
        )}
        <div className="list-groups">
          {[
            ["Need it", separatedItems.needed],
            ["Have it", separatedItems.picked]
          ].map(([sectionTitle, categoryGroups]) => (
            <section className="group" key={sectionTitle}>
              <h2>{sectionTitle}</h2>
              {categoryGroups.length === 0 && <p className="muted">No items here.</p>}
              {categoryGroups.map(({ category, items: categoryItems }) => (
                <div className="category-group" key={`${sectionTitle}-${category}`}>
                  <div className="category-heading">
                    <span>{category}</span>
                    <small>{categoryItems.length} item{categoryItems.length === 1 ? "" : "s"}</small>
                  </div>
                  {categoryItems.map((item) => (
                    <article className={`item-row ${item.status}`} key={item.itemId}>
                      <button className={`badge ${item.status}`} onClick={() => advanceStatus(item)}>{statusLabel(item.status)}</button>
                      <div className="item-content">
                        <strong>{item.name}</strong>
                        <div className="item-meta">
                          <span><b>Qty</b>{item.quantity || "Not set"}</span>
                          <span><b>Brand</b>{item.brandPreference || "Any brand"}</span>
                          <span><b>Repeat</b>{repeatLabel(item)}</span>
                          {item.nextRepeatAt && <span><b>Next</b>{new Date(item.nextRepeatAt).toLocaleDateString()}</span>}
                        </div>
                        {item.notes && <p className="item-notes">{item.notes}</p>}
                        {displayStatus(item.status) === "needed"
                          ? <span className="shopping-hint">Tap status when you have this item</span>
                          : <span className="shopping-hint">Tap status to move it back to Need it</span>}
                      </div>
                      <div className="row-actions">
                        <button className="icon-button" onClick={() => setEditingItem(item)} title="Edit item"><Pencil size={18} /></button>
                        <button className="icon-button danger" onClick={() => removeItem(item)} title="Remove item"><Trash2 size={18} /></button>
                      </div>
                    </article>
                  ))}
                </div>
              ))}
            </section>
          ))}
        </div>
        <button className="fab" onClick={() => setShowAdd(true)}><Plus size={22} /> Add Item</button>
        {showAdd && <ItemFormSheet mode="add" isTemporary={isTemporary} onClose={() => setShowAdd(false)} />}
        {editingItem && <ItemFormSheet mode="edit" isTemporary={isTemporary} item={editingItem} onClose={() => setEditingItem(null)} />}
        {showRemoved && (
          <RemovedItemsPanel
            items={removedItems}
            onClose={() => setShowRemoved(false)}
            onRestore={restoreItem}
          />
        )}
      </section>
    </Shell>
  );
}

function RemovedItemsPanel({ items, onClose, onRestore }) {
  return (
    <div className="sheet-backdrop">
      <section className="sheet">
        <h2>Removed Items</h2>
        {items.length === 0 && <p className="muted">No removed items to restore.</p>}
        <div className="removed-list">
          {items.map((item) => (
            <article className="removed-row" key={item.itemId}>
              <div>
                <strong>{item.name}</strong>
                <span>Removed {new Date(item.deletedAt).toLocaleString()}</span>
              </div>
              <button className="secondary" onClick={() => onRestore(item)}><RotateCcw size={16} /> Restore</button>
            </article>
          ))}
        </div>
        <div className="actions">
          <button className="secondary" onClick={onClose}>Close</button>
        </div>
      </section>
    </div>
  );
}

function ItemFormSheet({ mode, item, isTemporary, onClose }) {
  const { listId, upsertItem } = useAppStore();
  const parsedQuantity = splitQuantity(item?.quantity);
  const [form, setForm] = useState({
    name: item?.name || "",
    quantityAmount: parsedQuantity.amount,
    quantityUnit: parsedQuantity.unit,
    category: item?.category || "Produce",
    notes: item?.notes || "",
    brandPreference: item?.brandPreference || "",
    repeatInterval: repeatIntervalForItem(item)
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isEdit = mode === "edit";

  async function submit(event) {
    event.preventDefault();
    setError("");
    const quantityAmount = form.quantityAmount.trim();
    if (quantityAmount && (!/^\d+(\.\d+)?$/.test(quantityAmount) || Number(quantityAmount) <= 0)) {
      setError("Quantity amount must be a positive number, for example 1, 2, or 2.5.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        quantityAmount,
        quantityUnit: form.quantityUnit,
        category: form.category,
        notes: form.notes,
        brandPreference: form.brandPreference,
        repeatInterval: form.repeatInterval
      };
      if (isTemporary) {
        const quantity = quantityAmount ? [quantityAmount, form.quantityUnit].filter(Boolean).join(" ") : null;
        upsertItem({
          itemId: item?.itemId || crypto.randomUUID(),
          listId: "temporary",
          name: payload.name.trim(),
          quantity,
          category: payload.category,
          notes: payload.notes || null,
          brandPreference: payload.brandPreference || null,
          repeatInterval: payload.repeatInterval,
          repeatInFutureLists: payload.repeatInterval !== "none",
          status: item?.status || "needed",
          updatedAt: new Date().toISOString()
        });
      } else {
        const data = isEdit
          ? await itemService.update(item.itemId, payload)
          : await itemService.create(listId, payload);
        upsertItem(data.item);
      }
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sheet-backdrop">
      <form className="sheet" onSubmit={submit}>
        <h2>{isEdit ? "Edit item" : "Add item"}</h2>
        <Field label="Product name" placeholder="Milk, bread, apples" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={error && !form.name ? "Name is required" : ""} />
        <div className="quantity-row">
          <Field label="Amount" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="Example: 2" value={form.quantityAmount} onChange={(e) => setForm({ ...form, quantityAmount: e.target.value })} />
          <label className="field">
            <span>Unit</span>
            <select value={form.quantityUnit} onChange={(e) => setForm({ ...form, quantityUnit: e.target.value })}>
              {quantityUnits.map((unit) => <option key={unit} value={unit}>{unit}</option>)}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Category</span>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </label>
        <Field label="Brand preference" placeholder="Optional: Puck, Lactel, any preferred brand" value={form.brandPreference} onChange={(e) => setForm({ ...form, brandPreference: e.target.value })} />
        <label className="field">
          <span>Repeat schedule</span>
          <select value={form.repeatInterval} onChange={(e) => setForm({ ...form, repeatInterval: e.target.value })}>
            {repeatIntervals.map((interval) => <option key={interval.value} value={interval.value}>{interval.label}</option>)}
          </select>
        </label>
        <TextAreaField label="Notes" placeholder="Optional: low fat, no sugar, check expiry date" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
        {error && <p className="form-error">{error}</p>}
        <div className="actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={loading}>{loading ? "Saving..." : isEdit ? "Save Changes" : "Add Item"}</button>
        </div>
      </form>
    </div>
  );
}

function HistoryScreen() {
  const { listId, historyLog, setHistory, upsertItem } = useAppStore();
  const [actionFilter, setActionFilter] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadHistory() {
      if (!listId) return;
      setLoading(true);
      try {
        setHistory(await historyService.list(listId));
        setError("");
      } catch (err) {
        setHistory([]);
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, [listId]);

  const filteredHistory = actionFilter
    ? historyLog.filter((entry) => entry.action === actionFilter)
    : historyLog;

  async function addAgain(entry) {
    try {
      const data = await itemService.create(listId, {
        name: entry.itemName,
        quantity: entry.quantity || "",
        category: entry.category || "Other",
        notes: entry.notes || "",
        brandPreference: entry.brandPreference || ""
      });
      upsertItem(data.item);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Shell>
      <section className="page">
        <div className="page-header">
          <div>
            <h1>History</h1>
            <p>Review household actions and quickly re-add frequent items.</p>
          </div>
          <select value={actionFilter} onChange={(event) => setActionFilter(event.target.value)}>
            <option value="">All actions</option>
            <option value="added">Added</option>
            <option value="picked">Have it</option>
            <option value="removed">Removed</option>
            <option value="restored">Restored</option>
          </select>
        </div>
        {error && <p className="form-error">{error}</p>}
        {loading && <p className="status-message">Loading history...</p>}
        {!loading && filteredHistory.length === 0 && (
          <EmptyState
            title={actionFilter ? "No matching history" : "No history yet"}
            message={actionFilter ? "Try selecting all actions." : "Actions appear here after items are changed."}
          />
        )}
        <div className="history-list">
          {filteredHistory.map((entry) => (
            <article className="history-row" key={entry.historyId}>
              <Check size={18} />
              <div>
                <strong>{entry.itemName}</strong>
                <span>{entry.action} by {entry.memberName} - {new Date(entry.timestamp).toLocaleString()}</span>
              </div>
              <button className="secondary" onClick={() => addAgain(entry)}><Plus size={16} /> Add Again</button>
            </article>
          ))}
        </div>
      </section>
    </Shell>
  );
}

function ProfileScreen() {
  const navigate = useNavigate();
  const { currentUser, currentHousehold, clearHouseholdSelection, setHouseholds } = useAppStore();
  const [error, setError] = useState("");

  async function deleteCurrentHousehold() {
    if (!currentHousehold) return;
    if (!window.confirm(`Delete ${currentHousehold.name}? This removes its members, lists, items, and history.`)) return;

    try {
      await householdService.remove(currentHousehold.householdId);
      const households = await householdService.mine();
      setHouseholds(households);
      clearHouseholdSelection();
      navigate(households.length > 0 ? "/households" : "/household");
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <Shell>
      <section className="page narrow">
        <div className="panel">
          <h1>Profile</h1>
          <p><strong>Name:</strong> {currentUser?.name}</p>
          <p><strong>Email:</strong> {currentUser?.email}</p>
          {error && <p className="form-error">{error}</p>}
          {currentHousehold ? (
            <>
              <p><strong>Household:</strong> {currentHousehold.name}</p>
              <p><strong>Invite code:</strong> {currentHousehold.inviteCode || "Unavailable after joining"}</p>
              <button className="ghost danger" onClick={deleteCurrentHousehold}>Delete Household</button>
            </>
          ) : (
            <div className="setup-callout">
              <p>You have not created or joined a household yet.</p>
              <Link className="button primary" to="/household">Set Up Household</Link>
            </div>
          )}
        </div>
      </section>
    </Shell>
  );
}

function EmptyState({ title, message }) {
  return (
    <div className="empty-state">
      <Leaf size={42} />
      <h2>{title}</h2>
      <p>{message}</p>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/register" element={<AuthScreen mode="register" />} />
      <Route path="/login" element={<AuthScreen mode="login" />} />
      <Route path="/household" element={<Protected><HouseholdSetup /></Protected>} />
      <Route path="/households" element={<Protected><HouseholdSelectScreen /></Protected>} />
      <Route path="/household/create" element={<Protected><HouseholdForm mode="create" /></Protected>} />
      <Route path="/household/join" element={<Protected><HouseholdForm mode="join" /></Protected>} />
      <Route path="/dashboard" element={<Protected><HouseholdRequired><DashboardScreen /></HouseholdRequired></Protected>} />
      <Route path="/list" element={<Protected><HouseholdRequired><ListScreen /></HouseholdRequired></Protected>} />
      <Route path="/history" element={<Protected><HouseholdRequired><HistoryScreen /></HouseholdRequired></Protected>} />
      <Route path="/profile" element={<Protected><ProfileScreen /></Protected>} />
    </Routes>
  );
}
