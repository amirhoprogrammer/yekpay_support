import type {
  Customer,
  PaymentTransaction,
  RefundTransaction,
  TransactionStatus,
} from "../types/transaction";

// ---------------------------------------------------------------------------
// Seeded random: same seed => same data (needed for reproducible tests)
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createRandom(seed: number) {
  const next = mulberry32(seed);

  // Integer between min and max (both included)
  const int = (min: number, max: number): number =>
    Math.floor(next() * (max - min + 1)) + min;

  const item = <T>(items: readonly T[]): T => items[int(0, items.length - 1)];

  // true with the given probability (0..1)
  const chance = (probability: number): boolean => next() < probability;

  return { next, int, item, chance };
}

type Random = ReturnType<typeof createRandom>;

// ---------------------------------------------------------------------------
// Static sample data
// ---------------------------------------------------------------------------

// Number of decimal digits (ISO 4217) and a realistic amount range in MAJOR units
const currencyConfig: Record<
  string,
  { exponent: number; minMajor: number; maxMajor: number }
> = {
  EUR: { exponent: 2, minMajor: 20, maxMajor: 3000 },
  USD: { exponent: 2, minMajor: 20, maxMajor: 3000 },
  GBP: { exponent: 2, minMajor: 20, maxMajor: 2500 },
  AED: { exponent: 2, minMajor: 50, maxMajor: 10000 },
  TRY: { exponent: 2, minMajor: 200, maxMajor: 50000 },
  JPY: { exponent: 0, minMajor: 2000, maxMajor: 400000 },
  KWD: { exponent: 3, minMajor: 5, maxMajor: 800 },
};

const currencies = Object.keys(currencyConfig);

// Weighted status distribution for payments (sum = 100).
// "under_review" is intentionally NOT a known status: it simulates a new API status.
const statusWeights: ReadonlyArray<readonly [TransactionStatus, number]> = [
  ["succeeded", 62],
  ["pending", 6],
  ["failed", 8],
  ["refunded", 6],
  ["partially_refunded", 12],
  ["under_review", 6],
];

const customers: Customer[] = [
  { name: "Lukas Müller", email: "lukas.m@example.de", country: "DE" },
  { name: "Sato Kenji", email: "k.sato@example.jp", country: "JP" },
  { name: "Emma O'Brien", email: "emma@example.ie", country: "IE" },
  { name: "الصباح عبدالله", email: "a.alsabah@example.com", country: "KW" },
  { name: "Sophie Martin", email: "sophie.martin@example.fr", country: "FR" },
  { name: "James Wilson", email: "j.wilson@example.co.uk", country: "GB" },
  { name: "Fatima Al Nahyan", email: "fatima.n@example.ae", country: "AE" },
  { name: "Mehmet Yılmaz", email: "mehmet.y@example.com.tr", country: "TR" },
  { name: "Maria Rossi", email: "maria.rossi@example.it", country: "IT" },
  { name: "Hans Weber", email: "hans.weber@example.de", country: "DE" },
  { name: "John Smith", email: "john.smith@example.com", country: "US" },
  { name: "Noah Johnson", email: "noah.j@example.com", country: "US" },
];

const cardBrands = ["visa", "mastercard"];
const orderPrefixes = ["HTL", "TRV", "SHP"];

const descriptions: Array<string | null> = [
  "Hotel reservation",
  "Flight ticket",
  "Online shopping",
  "Travel booking",
  "Room 204, 3 nights",
  null,
];

// Dangerous text on purpose: the UI must render it as plain text (XSS test)
const XSS_DESCRIPTION =
  "<b>VIP</b> order <img src=x onerror=alert(document.cookie)>";

const refundReasons = [
  "Customer request",
  "Guest cancelled one night",
  "Duplicate payment",
  "Item not delivered",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Iran has no DST since 2022, so the offset is a fixed +03:30
const IRAN_OFFSET = "+03:30";

// Start of "today" in Iran, as a UTC timestamp (ms)
function getIranStartOfDay(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  const day = parts.find((part) => part.type === "day")!.value;

  return new Date(`${year}-${month}-${day}T00:00:00${IRAN_OFFSET}`).getTime();
}

function pickStatus(random: Random): TransactionStatus {
  const totalWeight = statusWeights.reduce(
    (sum, [, weight]) => sum + weight,
    0
  );
  let roll = random.next() * totalWeight;

  for (const [status, weight] of statusWeights) {
    if (roll < weight) return status;
    roll -= weight;
  }
  return "succeeded";
}

// Random amount in the MINOR unit of the currency, as an integer
function randomAmount(random: Random, currency: string): number {
  const { exponent, minMajor, maxMajor } = currencyConfig[currency];
  const unit = 10 ** exponent;

  const major = random.int(minMajor, maxMajor);
  const minorPart = exponent > 0 ? random.int(0, unit - 1) : 0;

  return major * unit + minorPart;
}

// 3% fee, integers only (no floating point multiplication)
function calculateFee(amount: number): number {
  return Math.floor((amount * 3) / 100);
}

// Split into refund amounts. The sum is exactly `amount` when full = true,
// otherwise strictly less than `amount`.
function splitRefundAmounts(
  random: Random,
  amount: number,
  full: boolean
): number[] {
  const low = Math.ceil(amount / 10);
  const high = Math.floor((amount * 9) / 10);

  if (full) {
    if (random.chance(0.6)) return [amount];
    const first = random.int(low, high);
    return [first, amount - first];
  }

  const total = random.int(low, high);
  if (random.chance(0.7)) return [total];
  const first = random.int(1, total - 1);
  return [first, total - first];
}

const pad = (value: number): string => String(value).padStart(6, "0");

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

export interface GeneratorOptions {
  seed?: number;
  now?: Date;
}

export interface GeneratedTransactions {
  payments: PaymentTransaction[];
  refunds: RefundTransaction[];
}

export function generateTransactions(
  count: number,
  options: GeneratorOptions = {}
): GeneratedTransactions {
  const { seed = 42, now = new Date() } = options;

  const random = createRandom(seed);
  const nowMs = now.getTime();
  const startOfDayMs = getIranStartOfDay(now);

  const payments: PaymentTransaction[] = [];
  const refunds: RefundTransaction[] = [];

  for (let index = 0; index < count; index++) {
    const customer = random.item(customers);
    const currency = random.item(currencies);
    const amount = randomAmount(random, currency);
    const status = pickStatus(random);

    // Between the start of today (Iran) and NOW: never in the future
    const createdAtMs = startOfDayMs + random.int(0, nowMs - startOfDayMs);

    const payment: PaymentTransaction = {
      id: `tx_${pad(index + 1)}`,
      type: "payment",
      parentId: null,
      status,
      amount: String(amount),
      fee: String(calculateFee(amount)),
      currency,
      createdAt: new Date(createdAtMs).toISOString(),
      orderId: `${random.item(orderPrefixes)}-${10001 + index}`,
      customer,
      card: {
        brand: random.item(cardBrands),
        last4: String(random.int(0, 9999)).padStart(4, "0"),
        country: customer.country,
      },
      description:
        index % 500 === 7 ? XSS_DESCRIPTION : random.item(descriptions),
    };

    payments.push(payment);

    // A refunded payment must have real refunds that add up correctly
    if (status === "refunded" || status === "partially_refunded") {
      const amounts = splitRefundAmounts(random, amount, status === "refunded");
      let refundTimeMs = createdAtMs;

      for (const refundAmount of amounts) {
        refundTimeMs = random.int(refundTimeMs, nowMs);

        refunds.push({
          id: `tx_rf_${pad(refunds.length + 1)}`,
          type: "refund",
          parentId: payment.id,
          status: "succeeded",
          amount: String(refundAmount),
          fee: "0",
          currency: payment.currency,
          createdAt: new Date(refundTimeMs).toISOString(),
          orderId: payment.orderId,
          customer: payment.customer,
          card: payment.card,
          description: random.item(refundReasons),
        });
      }
    }
  }

  return { payments, refunds };
}
