const BASE_URL = process.env.API_BASE_URL || "http://localhost:4000";
const API_URL = `${BASE_URL}/api`;

const state = {
  token: "",
  householdId: "",
  listId: "",
  repeatingItemId: "",
  oneTimeItemId: "",
  newListId: ""
};

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function request(path, options = {}) {
  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
    ...options.headers
  };

  const response = await fetch(path.startsWith("http") ? path : `${API_URL}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await response.text();
  const json = text ? JSON.parse(text) : {};

  if (!response.ok) {
    throw new Error(`${options.method || "GET"} ${path} failed with ${response.status}: ${text}`);
  }

  return json;
}

async function runStep(name, fn) {
  process.stdout.write(`- ${name}... `);
  await fn();
  console.log("passed");
}

async function cleanup() {
  if (!state.householdId || !state.token) return;
  try {
    await request(`/households/${state.householdId}`, { method: "DELETE" });
    console.log("- Cleanup test household... passed");
  } catch (error) {
    console.warn(`- Cleanup test household... skipped (${error.message})`);
  }
}

async function main() {
  const timestamp = Date.now();
  const email = `api-smoke-${timestamp}@example.com`;
  const password = "password123";

  console.log(`Running Smart Grocery API smoke test against ${BASE_URL}`);

  try {
    await runStep("Health check", async () => {
      const json = await request(`${BASE_URL}/health`);
      assert(json.success === true, "Health response should be successful");
    });

    await runStep("Register user", async () => {
      const json = await request("/auth/register", {
        method: "POST",
        body: { name: "API Smoke Tester", email, password }
      });
      state.token = json.data.token;
      assert(state.token, "Register should return a token");
    });

    await runStep("Create household", async () => {
      const json = await request("/households", {
        method: "POST",
        body: { name: "API Smoke Household" }
      });
      state.householdId = json.data.householdId;
      state.listId = json.data.listId;
      assert(state.householdId, "Household id should be returned");
      assert(state.listId, "List id should be returned");
    });

    await runStep("Add repeating item", async () => {
      const json = await request(`/lists/${state.listId}/items`, {
        method: "POST",
        body: {
          name: "Milk",
          quantityAmount: "2",
          quantityUnit: "bottles",
          category: "Dairy",
          brandPreference: "Any brand",
          notes: "Smoke test repeating item",
          repeatInterval: "weekly"
        }
      });
      const item = json.data.item;
      state.repeatingItemId = item.itemId;
      assert(item.quantity === "2 bottles", "Quantity should be normalized");
      assert(item.status === "needed", "New item should start as needed");
      assert(item.repeatInterval === "weekly", "New item should be weekly recurring");
    });

    await runStep("Add one-time item", async () => {
      const json = await request(`/lists/${state.listId}/items`, {
        method: "POST",
        body: {
          name: "Birthday Candles",
          quantityAmount: "1",
          quantityUnit: "pack",
          category: "Other",
          notes: "Smoke test one-time item",
          repeatInterval: "none"
        }
      });
      const item = json.data.item;
      state.oneTimeItemId = item.itemId;
      assert(item.repeatInterval === "none", "One-time item should not repeat");
    });

    await runStep("Reject invalid quantity", async () => {
      const response = await fetch(`${API_URL}/lists/${state.listId}/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${state.token}`
        },
        body: JSON.stringify({
          name: "Invalid Quantity Item",
          quantityAmount: "abc",
          quantityUnit: "packs",
          category: "Other"
        })
      });
      assert(response.status === 400, "Invalid quantity should return 400");
    });

    await runStep("Edit repeating item", async () => {
      const json = await request(`/items/${state.repeatingItemId}`, {
        method: "PUT",
        body: {
          quantityAmount: "3",
          quantityUnit: "bottles",
          notes: "Updated by automated smoke test",
          repeatInterval: "weekly"
        }
      });
      assert(json.data.item.quantity === "3 bottles", "Edited quantity should be saved");
    });

    await runStep("Search items by text query", async () => {
      const milkSearch = await request(`/lists/${state.listId}/items?q=Milk`);
      const candleSearch = await request(`/lists/${state.listId}/items?q=Candles`);
      const missingSearch = await request(`/lists/${state.listId}/items?q=NotOnTheList`);
      assert(milkSearch.data.length === 1, "Milk search should return one item");
      assert(milkSearch.data[0].name === "Milk", "Milk search should return Milk");
      assert(candleSearch.data.length === 1, "Candles search should return one item");
      assert(candleSearch.data[0].name === "Birthday Candles", "Candles search should return Birthday Candles");
      assert(missingSearch.data.length === 0, "Unknown search should return no items");
    });

    await runStep("Register notification token", async () => {
      const json = await request("/notifications/tokens", {
        method: "POST",
        body: {
          token: `fake-fcm-token-${Date.now()}`,
          platform: "test"
        }
      });
      assert(json.data.registered === true, "Notification token should be registered");
    });

    await runStep("Record notification and handle Firebase fallback", async () => {
      const json = await request("/notifications/send", {
        method: "POST",
        body: {
          householdId: state.householdId,
          title: "Smoke Test",
          type: "item_added",
          message: "Smoke test notification"
        }
      });
      assert(json.data.recorded === 1, "Notification should be recorded for one member");
      assert(json.data.push.sent === 0, "No push should be sent without Firebase credentials");
    });

    await runStep("Mark items Have it", async () => {
      const first = await request(`/items/${state.repeatingItemId}/status`, {
        method: "PATCH",
        body: { status: "picked" }
      });
      const second = await request(`/items/${state.oneTimeItemId}/status`, {
        method: "PATCH",
        body: { status: "picked" }
      });
      assert(first.data.item.status === "picked", "Repeating item should be picked");
      assert(second.data.item.status === "picked", "One-time item should be picked");
    });

    await runStep("Finish shopping", async () => {
      const json = await request(`/shopping-lists/${state.listId}/finish`, { method: "PATCH" });
      state.newListId = json.data.listId;
      assert(json.data.scheduledItems === 1, "Only the weekly item should be scheduled");
      assert(json.data.copiedItems === 0, "Recurring items should not be copied immediately");
      assert(state.newListId !== state.listId, "A new list should be created");
    });

    await runStep("Verify new list waits for recurrence due date", async () => {
      const json = await request(`/lists/${state.newListId}/items`);
      assert(json.data.length === 0, "New list should stay empty until the weekly recurrence is due");
    });

    await cleanup();
    console.log("Smart Grocery API smoke test completed successfully.");
  } catch (error) {
    console.error("");
    console.error(`Smoke test failed: ${error.message}`);
    await cleanup();
    process.exitCode = 1;
  }
}

main();
