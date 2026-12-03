// Local preview API. Orders and payment results are simulated in memory;
// the real FastAPI service remains the only SSLCOMMERZ integration.
const http = require("node:http");
const { createHash, randomBytes, scryptSync, timingSafeEqual } = require("node:crypto");

const rows = [
  [1, "market-carry-bag", "Market Carry Bag", "A simple, roomy carry bag for gifts and everyday errands.", "Accessories", "390.00", 18, "photo-1544816155-12df9643f363", true],
  [2, "ceramic-morning-mug", "Ceramic Morning Mug", "Hand-finished ceramic with a comfortable handle and a calm matte glaze.", "Home", "650.00", 24, "photo-1514228742587-6b1558fcca3d", true],
  [3, "everyday-backpack", "Everyday Backpack", "A sturdy companion for short trips, with room for the essentials.", "Accessories", "2450.00", 12, "photo-1553062407-98eeb64c6a62", true],
  [4, "soft-cover-journal", "Soft Cover Journal", "Unlined pages for lists, sketches and ideas on the move.", "Stationery", "490.00", 31, "photo-1531346878377-a5be20888e57", false],
  [5, "amber-glass-vase", "Amber Glass Vase", "A warm accent piece for fresh stems or a quiet shelf.", "Home", "1150.00", 9, "photo-1578749556568-bc2c40e68b61", false],
  [6, "minimal-desk-lamp", "Minimal Desk Lamp", "Soft focused light for a slower evening and a clearer desk.", "Home", "2890.00", 7, "photo-1507473885765-e6ed057f782c", false],
  [7, "cotton-throw", "Cotton Woven Throw", "A breathable textured layer for the sofa or the end of a bed.", "Home", "1790.00", 14, "photo-1600210492486-724fe5c67fb0", false],
  [8, "daily-planner", "The Daily Planner", "A simple structure for your priorities, notes and small wins.", "Stationery", "590.00", 26, "photo-1506784983877-45594efa4cbe", false],
  [9, "watercolor-pan-set", "Watercolor Pan Set", "A pocket set of watercolor pans and brushes for sketches, washes and weekend painting.", "Art Supplies", "850.00", 22, "photo-1723763877779-9b66e5f569be", false],
  [10, "color-pencil-set", "Color Pencil Set", "Wooden colored pencils for drawing, coloring and blending soft layers.", "Art Supplies", "520.00", 28, "photo-1762542531647-9afc2ad5cbc8", false],
  [11, "wooden-pen-stand", "Wooden Pen Stand", "An upright wooden organizer for pens, pencils and other desk tools.", "Desk Essentials", "690.00", 17, "photo-1751107756601-66fa542b0e3c", false],
  [12, "desktop-calculator", "Desktop Calculator", "A compact calculator with clear number keys for school, budgets and everyday totals.", "Desk Essentials", "750.00", 15, "photo-1762831063004-bbd3ea38ba3a", false],
  [13, "compact-mechanical-keyboard", "Compact Mechanical Keyboard", "A green and cream keyboard with tactile mechanical keys for a compact desk setup.", "Tech Accessories", "3990.00", 8, "photo-1781120199829-824818a2383d", false],
  [14, "wireless-mouse", "Wireless Mouse", "A white wireless mouse with a low profile for a tidy desk or travel bag.", "Tech Accessories", "1390.00", 16, "photo-1772531606450-0dd023c265d7", false],
];
const products = rows.map(([id, slug, name, description, category, price_bdt, stock, image, featured]) => ({
  id, slug, name, description, category, price_bdt, stock, cost_bdt: null,
  image_url: `https://images.unsplash.com/${image}?w=900&q=85`, featured,
}));
const orders = new Map();
const users = new Map();
const sessions = new Map();
const avatars = new Map();
const deliveryProfiles = new Map();
const shippingFee = 80;
const coinsPerOrder = 10;
const redemptionCost = 1000;
const discountPercent = 20;
const port = Number(process.env.MOCK_PORT || 8200);
const origin = process.env.MOCK_FRONTEND_ORIGIN || "http://localhost:3100";
const adminEmail = (process.env.MOCK_ADMIN_EMAIL || "admin@gmail.com").toLowerCase();
const adminPassword = process.env.MOCK_ADMIN_PASSWORD || "admin123";
const cookieName = "aishop_demo_session";
const bdPhone = /^(?:\+?88)?01[3-9]\d{8}$/;
const bdPostcode = /^\d{4}$/;

function send(response, status, body, headers = {}) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", ...headers });
  response.end(JSON.stringify(body));
}
function cookie(request) {
  const raw = request.headers.cookie || "";
  const pair = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName}=`));
  return pair ? pair.slice(cookieName.length + 1) : "";
}
function currentSession(request) { return sessions.get(cookie(request)) || null; }
function avatarKey(session) { return `${session.role}:${session.email}`; }
function profileSession(session) {
  return { ...session, full_name: session.role === "customer" ? users.get(session.email)?.full_name : null,
    avatar: avatars.get(avatarKey(session)) || null };
}
function deliveryProfile(email) {
  const saved = deliveryProfiles.get(email);
  return {
    customer_name: saved?.customer_name || users.get(email)?.full_name || null,
    email: saved?.email || email,
    phone: saved?.phone || null, address: saved?.address || null,
    city: saved?.city || null, postcode: saved?.postcode || null,
  };
}
function customerOrders(email) {
  return [...orders.values()].filter((order) => order.account_email === email);
}
function customerRewards(email) {
  let earned = 0;
  let spent = 0;
  let held = 0;
  for (const order of customerOrders(email)) {
    if (order.status === "paid") {
      earned += coinsPerOrder;
      if (Number(order.discount_bdt) > 0) spent += redemptionCost;
    } else if (["pending", "needs_review"].includes(order.status) && Number(order.discount_bdt) > 0) {
      held += redemptionCost;
    }
  }
  return { balance: Math.max(0, earned - spent - held), pending_coins: held,
    coins_per_order: coinsPerOrder, redemption_cost: redemptionCost, discount_percent: discountPercent };
}
function orderCoins(order) {
  return order.account_email && order.status === "paid" ? coinsPerOrder : 0;
}
function requireAdmin(request, response) {
  const session = currentSession(request);
  if (!session || session.role !== "admin") { send(response, 401, { detail: "Administrator sign in required" }); return null; }
  return session;
}
function makeSession(response, email, role) {
  const token = randomBytes(32).toString("hex");
  sessions.set(token, { email, role });
  response.setHeader("Set-Cookie", `${cookieName}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`);
}
function hashPassword(password, salt = randomBytes(16)) {
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}
function verifyPassword(password, stored) {
  try {
    const [saltHex, digestHex] = stored.split(":");
    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(digestHex, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return timingSafeEqual(actual, expected);
  } catch { return false; }
}
async function readJson(request, limit = 16000) {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > limit) throw new Error("Request is too large");
  }
  return JSON.parse(raw);
}
function moneyNumber(value) { return Number(value || 0); }

function catalogAmount(value, minimum) {
  if (typeof value !== "string" && typeof value !== "number") return;
  const text = String(value);
  const amount = Number(text);
  if (/^[0-9]+(?:\.[0-9]{1,2})?$/.test(text) && amount >= minimum && amount <= 500000) {
    return amount.toFixed(2);
  }
}

function catalogText(value, maxLength) {
  if (typeof value !== "string") return;
  const cleaned = value.trim();
  if (cleaned && cleaned.length <= maxLength) return cleaned;
}

function productSummary({ id, slug, name, category, price_bdt, cost_bdt, stock }) {
  return { id, slug, name, category, price_bdt, cost_bdt, stock };
}

async function createProduct(request, response) {
  let body;
  try { body = await readJson(request); } catch { return send(response, 400, { detail: "Invalid product details" }); }
  const name = catalogText(body?.name, 150);
  const category = catalogText(body?.category, 60);
  const description = catalogText(body?.description, 2000);
  const stock = body?.stock;
  const price = catalogAmount(body?.price_bdt, 0.01);
  const cost = body?.cost_bdt == null ? null : catalogAmount(body.cost_bdt, 0);
  if (!name || !category || !description || !price || cost === undefined || !Number.isInteger(stock) || stock < 0 || stock > 1000000) {
    return send(response, 422, { detail: "Enter a name, category, description, valid price and stock quantity." });
  }
  const image = typeof body.image_url === "string" ? body.image_url.trim() : "";
  if (image) {
    try {
      const url = new URL(image);
      if (image.length > 500 || !["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error();
    } catch { return send(response, 422, { detail: "Enter a valid HTTP or HTTPS image URL." }); }
  }
  const normalized = name.toLowerCase().normalize("NFKD");
  const slug = normalized.replace(/[^\x00-\x7f]/g, "").replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "").slice(0, 90).replace(/-$/, "")
    || `product-${createHash("sha256").update(normalized).digest("hex").slice(0, 12)}`;
  if (products.some((product) => product.slug === slug)) {
    return send(response, 409, { detail: "A product with a similar name already exists. Choose a different name." });
  }
  const product = {
    id: Math.max(0, ...products.map((item) => item.id)) + 1,
    slug, name, category, description, stock, price_bdt: price, cost_bdt: cost,
    image_url: image || "/product-placeholder.svg", featured: false,
  };
  products.push(product);
  return send(response, 201, productSummary(product));
}

async function createOrder(request, response) {
  let body;
  try { body = await readJson(request); }
  catch { return send(response, 400, { detail: "Invalid checkout information" }); }
  const fields = ["customer_name", "email", "phone", "address", "city", "postcode"];
  if (!body || typeof body !== "object" ||
      fields.some((field) => typeof body[field] !== "string" || !body[field].trim()) ||
      !bdPhone.test(body.phone) || !bdPostcode.test(body.postcode) ||
      !Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) {
    return send(response, 422, { detail: "Please complete all delivery details" });
  }
  const seen = new Set();
  let subtotalCents = 0;
  const items = [];
  for (const line of body.items) {
    if (!line || typeof line !== "object") return send(response, 409, { detail: "A cart item is invalid" });
    const product = products.find((entry) => entry.id === line.product_id);
    if (!product || seen.has(line.product_id) || !Number.isInteger(line.quantity) ||
        line.quantity < 1 || line.quantity > 20 || line.quantity > product.stock) {
      return send(response, 409, { detail: "A cart item is no longer available in that quantity" });
    }
    seen.add(line.product_id);
    subtotalCents += Math.round(Number(product.price_bdt) * 100) * line.quantity;
    items.push({ name: product.name, product_id: product.id, unit_price_bdt: product.price_bdt,
      unit_cost_bdt: product.cost_bdt, quantity: line.quantity });
  }
  const session = currentSession(request);
  const accountEmail = session?.role === "customer" ? session.email : null;
  let discountCents = 0;
  if (body.redeem_coins === true) {
    if (!accountEmail) return send(response, 401, { detail: "Sign in as a customer to redeem coins" });
    if (customerRewards(accountEmail).balance < redemptionCost) {
      return send(response, 409, { detail: "You don’t have enough available coins for this discount" });
    }
    discountCents = Math.round(subtotalCents * discountPercent / 100);
    if (!discountCents) return send(response, 400, { detail: "The cart subtotal is too low for a coin discount" });
  }
  const total = (subtotalCents + shippingFee * 100 - discountCents) / 100;
  if (total < 10 || total > 500000) {
    return send(response, 400, { detail: "Order total is outside the payment gateway's BDT range" });
  }
  if (Number(body.expected_total_bdt) !== total) {
    return send(response, 409, { detail: "Cart total changed. Please review the updated prices and try again." });
  }
  const token = randomBytes(32).toString("hex");
  const order = {
    transaction_id: `DEMO${randomBytes(8).toString("hex")}`, status: "pending",
    customer_name: body.customer_name.trim(), email: body.email.trim().toLowerCase(),
    phone: body.phone.trim(), address: body.address.trim(), city: body.city.trim(), postcode: body.postcode.trim(),
    subtotal_bdt: (subtotalCents / 100).toFixed(2), shipping_bdt: shippingFee.toFixed(2),
    discount_bdt: (discountCents / 100).toFixed(2), total_bdt: total.toFixed(2),
    created_at: new Date().toISOString(), items,
    account_email: accountEmail,
  };
  orders.set(token, order);
  return send(response, 201, { order_token: token, checkout_url: `${origin}/demo-payment/${token}` });
}

const server = http.createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Access-Control-Allow-Credentials", "true");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (request.method === "OPTIONS") return send(response, 204, {});
  const path = new URL(request.url, "http://localhost").pathname;
  if (request.method === "GET" && path === "/") {
    response.writeHead(302, { Location: origin }); return response.end();
  }
  if (request.method === "GET" && path === "/health") return send(response, 200, { status: "demo" });
  if (request.method === "GET" && path === "/products") return send(response, 200, products);
  if (request.method === "GET" && path.startsWith("/products/")) {
    const product = products.find((entry) => entry.slug === path.slice(10));
    return send(response, product ? 200 : 404, product || { detail: "Product not found" });
  }
  if (request.method === "POST" && (path === "/auth/admin/login" || path === "/auth/login" || path === "/auth/register")) {
    let body;
    try { body = await readJson(request); } catch { return send(response, 400, { detail: "Invalid sign-in information" }); }
    let email = String(body.email || "").trim().toLowerCase();
    let role = "customer";
    if (path === "/auth/admin/login") {
      if (email !== adminEmail || body.password !== adminPassword) return send(response, 401, { detail: "Email or password is incorrect" });
      role = "admin";
    } else if (path === "/auth/register") {
      const fullName = String(body.full_name || "").trim();
      if (fullName.length < 2 || !email.includes("@") || typeof body.password !== "string" || body.password.length < 10) {
        return send(response, 422, { detail: "Enter your name, valid email and a password of at least 10 characters" });
      }
      if (users.has(email)) return send(response, 409, { detail: "An account with this email already exists" });
      users.set(email, { email, full_name: fullName, password_hash: hashPassword(body.password) });
    } else {
      const user = users.get(email);
      if (!user || !verifyPassword(String(body.password || ""), user.password_hash)) return send(response, 401, { detail: "Email or password is incorrect" });
    }
    makeSession(response, email, role);
    return send(response, path === "/auth/register" ? 201 : 200, profileSession({ email, role }));
  }
  if (request.method === "GET" && path === "/auth/session") {
    const session = currentSession(request);
    if (!session) return send(response, 401, { detail: "Please sign in" });
    return send(response, 200, profileSession(session));
  }
  if (path === "/auth/profile/delivery" && ["GET", "PATCH"].includes(request.method)) {
    const session = currentSession(request);
    if (!session || session.role !== "customer") return send(response, 401, { detail: "Customer sign in required" });
    if (request.method === "PATCH") {
      let body;
      try { body = await readJson(request); } catch { return send(response, 400, { detail: "Invalid delivery details" }); }
      if (!body || typeof body !== "object" || Array.isArray(body)) {
        return send(response, 400, { detail: "Invalid delivery details" });
      }
      const saved = { ...deliveryProfiles.get(session.email) };
      const lengths = { customer_name: [2, 100], email: [3, 150], phone: [11, 14], address: [5, 255], city: [2, 100], postcode: [4, 4] };
      for (const [field, [min, max]] of Object.entries(lengths)) {
        if (!(field in body)) continue;
        const value = typeof body[field] === "string" ? body[field].trim() : body[field];
        if (value !== null && value !== "" && (typeof value !== "string" || value.length < min || value.length > max)) {
          return send(response, 422, { detail: "Check the length of your saved contact and delivery details" });
        }
        saved[field] = value || null;
      }
      if ((saved.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saved.email)) ||
          (saved.phone && !bdPhone.test(saved.phone)) || (saved.postcode && !bdPostcode.test(saved.postcode))) {
        return send(response, 422, { detail: "Enter a valid email, Bangladesh mobile number, and four-digit postcode" });
      }
      deliveryProfiles.set(session.email, saved);
    }
    return send(response, 200, deliveryProfile(session.email));
  }
  if (request.method === "PATCH" && path === "/auth/profile/photo") {
    const session = currentSession(request);
    if (!session) return send(response, 401, { detail: "Please sign in" });
    let body;
    try { body = await readJson(request, 60100); } catch { return send(response, 400, { detail: "Invalid profile photo" }); }
    const avatar = body?.avatar;
    if (avatar === null) {
      avatars.delete(avatarKey(session));
    } else {
      const base64 = typeof avatar === "string" && avatar.length <= 60000 ?
        /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(avatar)?.[1] : null;
      const image = base64 && Buffer.from(base64, "base64");
      if (!image || image.length < 5 || image[0] !== 255 || image[1] !== 216 || image[2] !== 255 ||
          image[image.length - 2] !== 255 || image[image.length - 1] !== 217) {
        return send(response, 422, { detail: "Upload a valid profile photo" });
      }
      avatars.set(avatarKey(session), avatar);
    }
    return send(response, 200, { avatar });
  }
  if (request.method === "POST" && path === "/auth/logout") {
    sessions.delete(cookie(request));
    return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0` });
  }
  if (request.method === "GET" && path === "/auth/orders") {
    const session = currentSession(request);
    if (!session || session.role !== "customer") return send(response, 401, { detail: "Customer sign in required" });
    const history = customerOrders(session.email).reverse().slice(0, 100);
    return send(response, 200, history.map((order) => ({ ...order, coins_earned: orderCoins(order) })));
  }
  if (request.method === "GET" && path === "/auth/rewards") {
    const session = currentSession(request);
    if (!session || session.role !== "customer") return send(response, 401, { detail: "Customer sign in required" });
    return send(response, 200, customerRewards(session.email));
  }
  if (request.method === "GET" && path === "/admin/overview") {
    if (!requireAdmin(request, response)) return;
    const all = [...orders.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
    const paid = all.filter((order) => order.status === "paid");
    const now = new Date();
    const thisKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
    const monthKey = (order) => order.created_at.slice(0, 7);
    const thisPaid = paid.filter((order) => monthKey(order) === thisKey);
    const previousPaid = paid.filter((order) => monthKey(order) === prevKey);
    const profitComplete = thisPaid.every((order) => order.items.every((item) => item.unit_cost_bdt !== null));
    const profit = profitComplete ? thisPaid.reduce((sum, order) => sum + moneyNumber(order.subtotal_bdt) - Number(order.discount_bdt) -
      order.items.reduce((itemsCost, item) => itemsCost + moneyNumber(item.unit_cost_bdt) * item.quantity, 0), 0) : null;
    const monthly = Array.from({ length: 6 }, (_, index) => {
      const month = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
      return { month: key, revenue_bdt: paid.filter((order) => monthKey(order) === key).reduce((sum, order) => sum + moneyNumber(order.total_bdt), 0).toFixed(2) };
    });
    const enriched = all.map((order) => {
      const complete = order.items.every((item) => item.unit_cost_bdt !== null);
      return { ...order, gross_profit_bdt: order.status === "paid" && complete ? (moneyNumber(order.subtotal_bdt) - Number(order.discount_bdt) - order.items.reduce((sum, item) => sum + moneyNumber(item.unit_cost_bdt) * item.quantity, 0)).toFixed(2) : null };
    });
    return send(response, 200, {
      admin_email: adminEmail,
      revenue_this_month_bdt: thisPaid.reduce((sum, order) => sum + moneyNumber(order.total_bdt), 0).toFixed(2),
      revenue_previous_month_bdt: previousPaid.reduce((sum, order) => sum + moneyNumber(order.total_bdt), 0).toFixed(2),
      paid_orders_this_month: thisPaid.length, paid_orders_total: paid.length,
      buyers_total: new Set(paid.map((order) => order.email)).size,
      gross_profit_this_month_bdt: profit === null ? null : profit.toFixed(2),
      profit_costs_complete: profitComplete,
      profit_note: "Gross margin uses item purchase costs; shipping and overhead are excluded.",
      monthly_revenue: monthly, orders: enriched,
      products: products.map(productSummary),
    });
  }
  if (request.method === "POST" && path === "/admin/products") {
    if (!requireAdmin(request, response)) return;
    return createProduct(request, response);
  }
  const costMatch = /^\/admin\/products\/(\d+)\/cost$/.exec(path);
  if (request.method === "PATCH" && costMatch) {
    if (!requireAdmin(request, response)) return;
    let body;
    try { body = await readJson(request); } catch { return send(response, 400, { detail: "Invalid cost" }); }
    const product = products.find((entry) => entry.id === Number(costMatch[1]));
    const cost = catalogAmount(body?.cost_bdt, 0);
    if (!product) return send(response, 404, { detail: "Product not found" });
    if (cost === undefined) return send(response, 422, { detail: "Enter a valid nonnegative purchase cost." });
    product.cost_bdt = cost;
    return send(response, 200, { id: product.id, cost_bdt: product.cost_bdt });
  }
  const priceMatch = /^\/admin\/products\/(\d+)\/price$/.exec(path);
  if (request.method === "PATCH" && priceMatch) {
    if (!requireAdmin(request, response)) return;
    let body;
    try { body = await readJson(request); } catch { return send(response, 400, { detail: "Invalid price" }); }
    const price = catalogAmount(body?.price_bdt, 0.01);
    if (price === undefined) {
      return send(response, 422, { detail: "Enter a selling price between ৳0.01 and ৳500,000 with at most two decimal places." });
    }
    const product = products.find((entry) => entry.id === Number(priceMatch[1]));
    if (!product) return send(response, 404, { detail: "Product not found" });
    product.price_bdt = price;
    return send(response, 200, { id: product.id, price_bdt: product.price_bdt });
  }
  if (request.method === "GET" && path === "/checkout/config") return send(response, 200, { shipping_fee_bdt: shippingFee.toFixed(2) });
  if (request.method === "POST" && path === "/orders") return createOrder(request, response);
  if (request.method === "GET" && path.startsWith("/orders/")) {
    const order = orders.get(path.slice(8));
    return send(response, order ? 200 : 404, order ? { ...order, coins_earned: orderCoins(order) } : { detail: "Demo order not found" });
  }
  const match = /^\/demo-payments\/([^/]+)\/(complete|cancel)$/.exec(path);
  if (request.method === "POST" && match) {
    const order = orders.get(match[1]);
    if (!order) return send(response, 404, { detail: "Demo order not found" });
    if (match[2] === "cancel" && order.status === "pending") {
      order.status = "cancelled";
    } else if (match[2] === "complete" && order.status === "pending") {
      const available = order.items.every((item) => {
        const product = products.find((entry) => entry.id === item.product_id);
        return product && product.stock >= item.quantity;
      });
      order.status = available ? "paid" : "needs_review";
      if (available) for (const item of order.items) products.find((product) => product.id === item.product_id).stock -= item.quantity;
    }
    return send(response, 200, { status: order.status });
  }
  return send(response, 404, { detail: "Route not found in demo preview" });
});

server.listen(port, "127.0.0.1", () => console.log(`Demo API ready at http://localhost:${port}`));
