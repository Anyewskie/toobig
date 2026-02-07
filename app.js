feather.replace();

const $ = (id) => document.getElementById(id);

const sections = {
  login: $("login"),
  signup: $("signup"),
  ordering: $("ordering"),
  account: $("account"),
  orderConfirmation: $("orderConfirmation"),
};

const navbarOrderingBtn = $("navbarOrderingBtn");
const navbarAccountBtn = $("navbarAccountBtn");

const products = { slim: 30, round: 30, pet: 15, cups: 5, smallCups: 3 };
const quantities = { slim: 0, round: 0, pet: 0, cups: 0, smallCups: 0 };

const LS_KEYS = {
  account: "toobig_account",
  orders: "toobig_orders",
  loggedIn: "toobig_logged_in",
};

let isLoggedIn = false;
let orderHistory = [];
let accountData = { name: "", email: "", phone: "", address: "" };

function showSection(key) {
  Object.values(sections).forEach((el) => el.classList.add("hidden"));
  sections[key].classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function updateNavbar() {
  const action = isLoggedIn ? "remove" : "add";
  navbarOrderingBtn.classList[action]("hidden");
  navbarAccountBtn.classList[action]("hidden");
}

function money(n) {
  return `₱${Number(n || 0).toFixed(2)}`;
}

function computeTotal() {
  return Object.keys(quantities).reduce((sum, k) => sum + quantities[k] * products[k], 0);
}

function updateTotalUI() {
  $("totalAmount").textContent = money(computeTotal());
}

function setQty(product, value) {
  quantities[product] = Math.max(0, value);
  $(product + "Qty").textContent = String(quantities[product]);
  updateTotalUI();
}

function resetOrder() {
  Object.keys(quantities).forEach((k) => setQty(k, 0));
  $("deliveryAddress").value = "";
}

function showToast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => t.classList.remove("show"), 2600);
}

function saveState() {
  localStorage.setItem(LS_KEYS.loggedIn, String(isLoggedIn));
  localStorage.setItem(LS_KEYS.orders, JSON.stringify(orderHistory));
  localStorage.setItem(LS_KEYS.account, JSON.stringify(accountData));
}

function loadState() {
  try {
    isLoggedIn = localStorage.getItem(LS_KEYS.loggedIn) === "true";
    const ord = localStorage.getItem(LS_KEYS.orders);
    const acc = localStorage.getItem(LS_KEYS.account);
    orderHistory = ord ? JSON.parse(ord) : [];
    accountData = acc ? JSON.parse(acc) : { name: "", email: "", phone: "", address: "" };
  } catch {
    // ignore
  }
}

function syncAccountUI() {
  $("accountFullName").value = accountData.name || "";
  $("accountEmailInput").value = accountData.email || "";
  $("accountPhone").value = accountData.phone || "";
  $("accountAddress").value = accountData.address || "";
}

function renderOrders() {
  const pendingWrap = $("pendingOrders");
  const allWrap = $("orderHistory");

  const pending = orderHistory.filter((o) => o.status === "Pending");

  pendingWrap.innerHTML = pending.length
    ? pending.map((o) => orderCard(o, true)).join("")
    : `<div class="text-gray-600 text-sm">No pending orders.</div>`;

  allWrap.innerHTML = orderHistory.length
    ? orderHistory.slice().reverse().map((o) => orderCard(o, false)).join("")
    : `<div class="text-gray-600 text-sm">No orders yet.</div>`;

  // attach cancel actions
  pending.forEach((o) => {
    const btn = document.querySelector(`[data-cancel="${o.id}"]`);
    if (btn) btn.addEventListener("click", () => cancelOrder(o.id));
  });
}

function orderCard(order, withCancel) {
  const statusClass =
    order.status === "Pending"
      ? "bg-blue-100 text-blue-700"
      : "bg-red-100 text-red-700";

  return `
    <div class="border rounded-lg p-3 flex items-start justify-between gap-3">
      <div>
        <div class="font-semibold">Order ${order.id}</div>
        <div class="text-sm text-gray-600">${order.date}</div>
        <div class="text-sm text-gray-600">${order.itemsText}</div>
        <div class="text-sm text-gray-800 mt-1">
          Total: <span class="font-semibold">${money(order.total)}</span>
        </div>
      </div>

      <div class="flex flex-col items-end gap-2">
        <span class="text-xs px-2 py-1 rounded ${statusClass}">${order.status}</span>
        ${
          withCancel
            ? `<button data-cancel="${order.id}"
                class="text-sm px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700"
                type="button">Cancel</button>`
            : ``
        }
      </div>
    </div>
  `;
}

function cancelOrder(orderId) {
  if (!confirm("Cancel this order?")) return;
  const o = orderHistory.find((x) => x.id === orderId);
  if (!o || o.status !== "Pending") return;
  o.status = "Cancelled";
  saveState();
  renderOrders();
  showToast("Order cancelled.");
}

// --- events ---
// signup link
$("signupLink").addEventListener("click", (e) => {
  e.preventDefault();
  showSection("signup");
});

$("backToLoginBtn").addEventListener("click", () => showSection("login"));

$("loginForm").addEventListener("submit", (e) => {
  e.preventDefault();

  const password = $("password").value;
  if (password.length < 8) {
    showToast("Password must be at least 8 characters.");
    return;
  }

  isLoggedIn = true;
  saveState();
  updateNavbar();
  showSection("ordering");
  showToast("Logged in.");
});

$("signupForm").addEventListener("submit", (e) => {
  e.preventDefault();

  accountData.name = $("signupName").value.trim();
  accountData.email = $("signupEmail").value.trim();
  accountData.phone = $("signupPhone").value.trim();
  accountData.address = "";

  isLoggedIn = true;
  saveState();
  updateNavbar();
  syncAccountUI();
  renderOrders();
  showSection("account");
  showToast("Account created.");
});

// quantity buttons
document.querySelectorAll(".quantity-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const type = btn.dataset.type;
    const product = btn.dataset.product;
    if (!product) return;

    if (type === "increment") setQty(product, quantities[product] + 1);
    if (type === "decrement") setQty(product, quantities[product] - 1);
  });
});

$("placeOrderBtn").addEventListener("click", () => {
  const hasItems = Object.values(quantities).some((q) => q > 0);
  if (!hasItems) return showToast("Please add at least 1 item.");

  const address = $("deliveryAddress").value.trim();
  if (!address) return showToast("Please enter delivery address.");

  const itemsText = Object.keys(products)
    .filter((k) => quantities[k] > 0)
    .map((k) => `${k}: ${quantities[k]}`)
    .join(", ");

  const newOrder = {
    id: "WF" + (1000 + orderHistory.length),
    date: new Date().toLocaleString(),
    total: computeTotal(),
    status: "Pending",
    itemsText,
    address,
  };

  orderHistory.push(newOrder);
  saveState();

  $("orderId").textContent = newOrder.id;
  showSection("orderConfirmation");
  resetOrder();
  showToast("Order placed.");
});

$("resetOrderBtn").addEventListener("click", () => {
  resetOrder();
  showToast("Reset.");
});

$("newOrderBtn").addEventListener("click", () => showSection("ordering"));

$("goAccountBtn").addEventListener("click", () => {
  syncAccountUI();
  renderOrders();
  showSection("account");
});

$("saveAccountBtn").addEventListener("click", () => {
  accountData.name = $("accountFullName").value.trim();
  accountData.email = $("accountEmailInput").value.trim();
  accountData.phone = $("accountPhone").value.trim();
  accountData.address = $("accountAddress").value.trim();

  saveState();
  showToast("Saved.");
});

$("logoutBtn").addEventListener("click", () => {
  isLoggedIn = false;
  saveState();
  updateNavbar();
  showSection("login");
  showToast("Logged out.");
});

// Navbar navigation (Order is now only here)
navbarOrderingBtn.addEventListener("click", () => showSection("ordering"));

navbarAccountBtn.addEventListener("click", () => {
  syncAccountUI();
  renderOrders();
  showSection("account");
});

// init
loadState();
updateNavbar();
updateTotalUI();
renderOrders();
if (isLoggedIn) showSection("ordering");
else showSection("login");

feather.replace();
