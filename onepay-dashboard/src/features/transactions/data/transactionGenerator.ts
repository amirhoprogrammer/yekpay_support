import type {
  PaymentTransaction,
  KnownTransactionStatus,
} from "../types/transaction";

// Supported currencies based on the API documentation
const currencies = ["EUR", "USD", "GBP", "AED", "TRY", "JPY", "KWD"];

// Available transaction statuses
const statuses: KnownTransactionStatus[] = [
  "succeeded",
  "pending",
  "failed",
  "refunded",
  "partially_refunded",
  "under_review",
];

// Sample customers
const customers = [
  { name: "Lukas Müller", email: "lukas@example.de", country: "DE" },
  { name: "Sato Kenji", email: "kenji@example.jp", country: "JP" },
  { name: "Emma Brown", email: "emma@example.ie", country: "IE" },
  { name: "Ali Rezaei", email: "ali@example.com", country: "IR" },
  { name: "John Smith", email: "john@example.com", country: "US" },
];

// Card brands
const cardBrands = ["visa", "mastercard"];

// Sample descriptions
const descriptions = [
  "Hotel reservation",
  "Flight ticket",
  "Online shopping",
  "Travel booking",
  "Room 204, 3 nights",
  null,
];

// Generate a random integer between min and max
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Pick a random item from an array
function randomItem<T>(items: T[]): T {
  return items[randomInt(0, items.length - 1)];
}

// Get today's date in Iran
function getIranToday(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;
  const day = parts.find((part) => part.type === "day")!.value;

  return `${year}-${month}-${day}`;
}

// Generate a random timestamp within today's Iran time
function generateTodayDate(): string {
  const iranToday = getIranToday();

  const startOfDay = new Date(`${iranToday}T00:00:00+03:30`).getTime();

  const randomTimestamp = startOfDay + randomInt(0, 24 * 60 * 60 * 1000 - 1);

  return new Date(randomTimestamp).toISOString();
}

// Main transaction generator
export function generateTransactions(count: number): PaymentTransaction[] {
  return Array.from({ length: count }, (_, index) => {
    const customer = randomItem(customers);

    const amount = randomInt(1000, 5000000);

    const status = statuses[index % statuses.length];

    const currency = currencies[index % currencies.length];

    return {
      id: `tx_${String(index + 1).padStart(6, "0")}`,

      type: "payment",
      parentId: null,

      orderId: `ORD-${10000 + index + 1}`,

      customer,

      card: {
        brand: randomItem(cardBrands),
        last4: String(randomInt(0, 9999)).padStart(4, "0"),
        country: customer.country,
      },

      amount: String(amount),
      fee: String(Math.floor(amount * 0.03)),

      currency,

      status,

      createdAt: generateTodayDate(),

      description: randomItem(descriptions),
    };
  });
}
