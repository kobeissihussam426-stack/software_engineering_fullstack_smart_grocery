const { io } = require("socket.io-client");

const BASE_URL = process.env.API_BASE_URL || "http://localhost:4000";
const API_URL = `${BASE_URL}/api`;
const CLIENT_COUNT = Number(process.env.REALTIME_CLIENTS || 5);
const UPDATE_COUNT = Number(process.env.REALTIME_UPDATES || 12);

const state = {
  token: "",
  householdId: "",
  listId: "",
  itemId: ""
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function setupData() {
  const timestamp = Date.now();
  const email = `realtime-${timestamp}@example.com`;

  const registered = await request("/auth/register", {
    method: "POST",
    body: {
      name: "Realtime Tester",
      email,
      password: "password123"
    }
  });
  state.token = registered.data.token;

  const household = await request("/households", {
    method: "POST",
    body: { name: "Realtime Stress Household" }
  });
  state.householdId = household.data.householdId;
  state.listId = household.data.listId;

  const item = await request(`/lists/${state.listId}/items`, {
    method: "POST",
    body: {
      name: "Realtime Milk",
      quantityAmount: "1",
      quantityUnit: "bottle",
      category: "Dairy",
      repeatInFutureLists: true
    }
  });
  state.itemId = item.data.item.itemId;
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

function connectClient(index, receivedCounts) {
  return new Promise((resolve, reject) => {
    const socket = io(BASE_URL, {
      auth: { token: state.token },
      reconnection: false,
      timeout: 5000
    });

    const timeout = setTimeout(() => {
      socket.disconnect();
      reject(new Error(`Client ${index} did not connect in time`));
    }, 6000);

    socket.on("connect", () => {
      clearTimeout(timeout);
      socket.emit("join_household", state.householdId);
      resolve(socket);
    });

    socket.on("connect_error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });

    socket.on("list_updated", ({ item }) => {
      if (item?.itemId === state.itemId) {
        receivedCounts[index] += 1;
      }
    });
  });
}

async function main() {
  const sockets = [];
  const receivedCounts = Array.from({ length: CLIENT_COUNT }, () => 0);

  console.log(`Running realtime stress test against ${BASE_URL}`);
  console.log(`Simulated clients: ${CLIENT_COUNT}`);
  console.log(`Status updates: ${UPDATE_COUNT}`);

  try {
    await setupData();
    console.log("- Setup test user, household, and item... passed");

    for (let index = 0; index < CLIENT_COUNT; index += 1) {
      sockets.push(await connectClient(index, receivedCounts));
    }
    console.log("- Connected simulated clients... passed");

    await sleep(500);

    for (let index = 0; index < UPDATE_COUNT; index += 1) {
      const status = index % 2 === 0 ? "picked" : "needed";
      await request(`/items/${state.itemId}/status`, {
        method: "PATCH",
        body: { status }
      });
      await sleep(40);
    }
    console.log("- Sent rapid item status updates... passed");

    await sleep(1200);

    for (const [index, count] of receivedCounts.entries()) {
      assert(
        count === UPDATE_COUNT,
        `Client ${index + 1} received ${count}/${UPDATE_COUNT} list_updated events`
      );
    }
    console.log("- Verified every simulated client received every update... passed");

    for (const socket of sockets) socket.disconnect();
    await cleanup();
    console.log("Realtime stress test completed successfully.");
  } catch (error) {
    for (const socket of sockets) socket.disconnect();
    console.error("");
    console.error(`Realtime stress test failed: ${error.message}`);
    await cleanup();
    process.exitCode = 1;
  }
}

main();
