import type { PortfolioHolding } from "@/types/portfolio";

/**
 * Centralized portfolio configuration.
 * Illustrative Nasdaq Helsinki (OMXH) holdings — replace with actual holdings when provided.
 */
export const portfolio: PortfolioHolding[] = [
  {
    symbol: "AKTIA",
    name: "Aktia",
    quantity: 850,
    currency: "EUR",
  },
  {
    symbol: "MANTA",
    name: "Mandatum",
    quantity: 500,
    currency: "EUR",
  },
  {
    symbol: "NOKIA",
    name: "Nokia",
    quantity: 1000,
    currency: "EUR",
  },
  {
    symbol: "TYRES",
    name: "Nokian Renkaat",
    quantity: 200,
    currency: "EUR",
  },
  {
    symbol: "NDA-FI",
    name: "Nordea",
    quantity: 300,
    currency: "EUR",
  },
  {
    symbol: "SAMPO",
    name: "Sampo",
    quantity: 1300,
    currency: "EUR",
  },
  {
    symbol: "TELIA1",
    name: "Telia",
    quantity: 1500,
    currency: "EUR",
  },
  {
    symbol: "UPM",
    name: "UPM-Kymmene",
    quantity: 400,
    currency: "EUR",
  },
  {
    symbol: "VALMT",
    name: "Valmet",
    quantity: 400,
    currency: "EUR",
  },
  {
    symbol: "WISA",
    name: "WISA Group",
    quantity: 400,
    currency: "EUR",
  },
];
