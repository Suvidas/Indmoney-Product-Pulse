// The fees the workflow can explain, with text copied from INDmoney's own pages.
// A fee is only explained if reviews complain about it AND official text for it is saved here.
export const CHECKED = "23 December 2026"; // the day these pages were read

const PRICING = { title: "INDmoney pricing", url: "https://www.indmoney.com/pricing" };
const FOREX = { title: "INDmoney: INR to USD conversion and forex markup", url: "https://www.indmoney.com/learn/us-stocks/inr-to-usd-conversion-and-forex-markup" };
const WITHDRAW = { title: "INDmoney: How to withdraw money from a US stocks account", url: "https://www.indmoney.com/blog/us-stocks/how-to-withdraw-money-from-us-stocks-account" };
const TRANSFERS = { title: "INDmoney: Fund transfers to the US stocks wallet", url: "https://www.indmoney.com/us-stocks/fund-transfers" };

export const FEES = {
  us_conversion: {
    name: "US stocks: currency conversion and withdrawal cost",
    hint: "converting rupees to dollars or back, forex or exchange rate, bank charges when withdrawing US stocks money, hidden charges on US stocks",
    links: [FOREX, WITHDRAW],
    facts: [
      "INDmoney charges zero fees for withdrawing funds from your US Stocks account. While INDmoney itself doesn't charge anything, the intermediary bank may charge a fee.",
      "Forex markup is the difference between the reference exchange rate and the rate you actually get. It is charged by your bank.",
      "Forex conversion charges are 0.5% to 1.2% and charged by the bank.",
      "Forex markup is the cost of converting currency, charged by your bank. Brokerage is the cost of buying or selling a stock, charged by the platform.",
      "The conversion cost can hit you twice: once when you send money and once when you bring it back.",
      "Before a withdrawal is confirmed, the app shows a summary with the withdrawal amount, the applicable fees and the estimated amount you will receive in your Indian bank account after currency conversion.",
      "The final amount you receive depends on the USD to INR conversion rate at the time of the transaction.",
    ],
  },
  dp_charge: {
    name: "Indian stocks: DP charge when selling",
    hint: "unexpected deductions or charges when selling Indian stocks from the demat account",
    links: [PRICING, { title: "INDmoney home: Indian stocks", url: "https://www.indmoney.com/stocks" }],
    facts: [
      "DP charges are ₹18.5 + GST per ISIN sold. They are charged once per ISIN in a day, whatever the quantity or number of orders. There is no DP charge when you buy.",
      "The ₹18.5 is a ₹3.50 CDSL charge plus a ₹15 INDstocks charge, or ₹3.25 plus ₹15.25 for female account holders.",
      "GST of 18% applies on brokerage, DP charges, exchange transaction charges, SEBI turnover charges and auto square-off charges.",
      "STT is charged by the government on trades on the exchange. It is 0.1% on both buy and sell for equity delivery.",
    ],
  },
  us_brokerage: {
    name: "US stocks: brokerage per trade",
    hint: "brokerage or commission on each US stock trade being high or unclear",
    links: [PRICING, FOREX],
    facts: [
      "Brokerage on US stocks is 0.25% per trade on Plan A (maximum $25) or 0.10% per trade on Plan B (minimum $0.6, maximum $10).",
      "Account opening, AMC, deposits and withdrawals are $0. SEC charges on sell orders, the IFSCA turnover fee and GST apply on top.",
      "On Plan A, brokerage of 0.25% applies to SIP trades. On Plan B, SIP trades have zero brokerage.",
    ],
  },
};

// Every page used by the project.
export const SOURCES = [
  { title: "Google Play: INDmoney reviews", url: "https://play.google.com/store/apps/details?id=in.indwealth" },
  { title: "App Store: INDmoney reviews", url: "https://apps.apple.com/in/app/id1450178837" },
  PRICING, FOREX, WITHDRAW, TRANSFERS,
];
