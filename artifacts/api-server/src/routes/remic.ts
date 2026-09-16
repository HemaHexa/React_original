import { Router, type IRouter } from "express";
import {
  GetDealParams,
  GetDealResponse,
  GetDealsQueryParams,
  GetDealsResponse,
  GetDashboardResponse,
  GetExtractsQueryParams,
  GetExtractsResponse,
  GetMappingsQueryParams,
  GetMappingsResponse,
  PostChatBody,
  PostChatResponse,
} from "@workspace/api-zod";

type Deal = {
  id: string;
  name: string;
  trustName: string;
  issuer: string;
  dealType: string;
  processingStatus: string;
  documentCount: number;
  totalBalance: number;
  accuracy: number;
  processedAt: string;
  classCount?: number;
  mortgageType?: string;
};

const classes177 = [
  ["177-A", 58690000, "9.00%", "SEQ", "FIX", "April 15, 2006", "3129036L6"],
  ["177-B", 68640000, "9.00%", "TAC", "FIX", "February 15, 2012", "3129036M4"],
  ["177-C", 56530000, "9.00%", "TAC", "FIX", "February 15, 2015", "3129036N2"],
  ["177-D", 35170000, "9.00%", "TAC", "FIX", "July 15, 2016", "3129036P7"],
  ["177-E", 82300000, "9.00%", "TAC", "FIX", "October 15, 2019", "3129036Q5"],
  ["177-F", 34528800, "8.50%", "TAC", "FIX", "July 15, 2021", "3129036T9"],
  ["177-G", 23019200, "9.75%", "TAC", "FIX", "July 15, 2021", "3129036V4"],
  ["177-H", 40000000, "9.25%", "SUP/RTL", "FIX", "July 15, 2021", "3129036U6"],
  ["177-I", 1111200, "0%", "SEQ", "NPR", "July 15, 2021", "3129036R3"],
  ["177-R", 10800, "(7)", "NPR", "NPR", "July 15, 2021", "3129036S1"],
] as const;

const deals: Deal[] = [
  {
    id: "freddie-k80",
    name: "Freddie Mac REMIC Trust 2025-K80",
    trustName: "Freddie Mac REMIC Trust 2025-K80",
    issuer: "Freddie Mac",
    dealType: "Multifamily REMIC",
    processingStatus: "Reviewed",
    documentCount: 4,
    totalBalance: 1284000000,
    accuracy: 96.4,
    processedAt: "Sep 15, 2026",
    classCount: 10,
    mortgageType: "Multifamily",
  },
  {
    id: "freddie-k81",
    name: "Freddie Mac REMIC Trust 2025-K81",
    trustName: "Freddie Mac REMIC Trust 2025-K81",
    issuer: "Freddie Mac",
    dealType: "Multifamily REMIC",
    processingStatus: "In review",
    documentCount: 3,
    totalBalance: 1097000000,
    accuracy: 91.8,
    processedAt: "Sep 14, 2026",
    classCount: 8,
    mortgageType: "Multifamily",
  },
  {
    id: "fannie-c01",
    name: "Fannie Mae REMIC Trust 2025-C01",
    trustName: "Fannie Mae REMIC Trust 2025-C01",
    issuer: "Fannie Mae",
    dealType: "Single-family REMIC",
    processingStatus: "Reviewed",
    documentCount: 3,
    totalBalance: 846500000,
    accuracy: 94.7,
    processedAt: "Sep 12, 2026",
    classCount: 12,
    mortgageType: "Single-family",
  },
  {
    id: "fannie-c02",
    name: "Fannie Mae REMIC Trust 2025-C02",
    trustName: "Fannie Mae REMIC Trust 2025-C02",
    issuer: "Fannie Mae",
    dealType: "Single-family REMIC",
    processingStatus: "Processed",
    documentCount: 2,
    totalBalance: 672300000,
    accuracy: 89.6,
    processedAt: "Sep 10, 2026",
    classCount: 9,
    mortgageType: "Single-family",
  },
];

const classesFor = (dealId: string) => {
  if (dealId === "freddie-k80") {
    return classes177.map(([name, originalBalance, coupon, principalType, interestType, finalPaymentDate, cusip]) => ({
      name,
      originalBalance,
      currentBalance: Math.round(originalBalance * 0.84),
      coupon,
      principalType,
      interestType,
      finalPaymentDate,
      cusip,
      confidence: name === "177-R" ? 0.8 : 0.95,
    }));
  }

  const coupons = dealId === "freddie-k81" ? ["4.82%", "5.10%", "5.34%", "5.56%"] : ["5.05%", "5.21%", "5.42%", "5.63%"];
  return Array.from({ length: dealId === "fannie-c01" ? 8 : 6 }, (_, index) => ({
    name: `${dealId.startsWith("fannie") ? "C" : "K"}${index + 1}`,
    originalBalance: Math.round((dealId === "freddie-k81" ? 118000000 : 93000000) / (index + 2)),
    currentBalance: Math.round((dealId === "freddie-k81" ? 118000000 : 93000000) / (index + 2) * 0.91),
    coupon: coupons[index % coupons.length],
    principalType: index === 0 ? "SEQ" : index < 5 ? "TAC" : "SUP",
    interestType: "FIX",
    finalPaymentDate: `July ${15 + index}, ${2034 + index}`,
    cusip: `3139${String(index + 1).padStart(2, "0")}X${index + 1}7`,
    confidence: 0.89 + ((index + 1) % 5) / 100,
  }));
};

const detailFor = (deal: Deal) => ({
  ...deal,
  transaction: {
    seriesName: deal.id === "freddie-k80"
      ? "Multiclass Mortgage Participation Certificates (Guaranteed), Series 177"
      : `${deal.issuer} REMIC Trust ${deal.name.slice(-4)}`,
    issuerName: deal.issuer === "Freddie Mac" ? "Federal Home Loan Mortgage Corporation" : "Federal National Mortgage Association",
    settlementDate: deal.id === "freddie-k80" ? "June 27, 1990" : "June 15, 2025",
    closingDate: deal.id === "freddie-k80" ? "June 27, 1990" : "June 27, 2025",
    distributionDate: deal.id === "freddie-k80" ? "15th day of each month, commencing August 15, 1990" : "25th day of each month",
    offeringAmount: deal.id === "freddie-k80" ? 400000000 : deal.totalBalance,
    sourceDocument: deal.id === "freddie-k80" ? "177oc.pdf" : `${deal.id}-offering-circular.pdf`,
    identifier: deal.id === "freddie-k80" ? "M360-FM-DATA-20260915-B001-3513" : `REMIC-${deal.id.toUpperCase()}`,
  },
  classes: classesFor(deal.id),
  collateral: {
    mortgageCount: deal.id === "freddie-k80" ? 1248 : deal.id === "freddie-k81" ? 1051 : 6243,
    originalPoolBalance: deal.totalBalance,
    mortgageType: deal.mortgageType ?? "Mixed collateral",
    weightedAverageCoupon: deal.id === "freddie-k80" ? "9.75%" : "5.42%",
    weightedAverageMaturity: deal.id === "freddie-k80" ? "29.5 years" : "27.8 years",
    geographicMix: deal.issuer === "Freddie Mac"
      ? [{ label: "West", value: 34 }, { label: "South", value: 29 }, { label: "Midwest", value: 21 }, { label: "Northeast", value: 16 }]
      : [{ label: "South", value: 37 }, { label: "West", value: 26 }, { label: "Northeast", value: 22 }, { label: "Midwest", value: 15 }],
    creditEnhancement: deal.issuer === "Freddie Mac" ? "8.25% subordination" : "7.10% subordination",
    delinquencyRate: deal.id === "freddie-k80" ? "0.42%" : "0.31%",
  },
  distribution: {
    principal: deal.id === "freddie-k80" ? "Sequential, targeted amortization, and retail class priorities" : "Sequential and planned amortization class waterfall",
    interest: "Monthly pass-through on each distribution date",
    prepaymentAssumption: deal.id === "freddie-k80" ? "0% / 75% / 150% / 300% / 450% PSA scenarios" : "100% PSA base case with 25% to 300% sensitivities",
    paymentPriority: "Senior sequential classes before subordinate and residual interests",
  },
  documents: [
    {
      id: `${deal.id}-oc`,
      name: deal.id === "freddie-k80" ? "177oc.pdf" : `${deal.id}-offering-circular.pdf`,
      type: "Offering circular",
      status: deal.processingStatus === "In review" ? "Reviewing" : "Processed",
      pages: deal.id === "freddie-k80" ? 25 : 186,
      processedAt: deal.processedAt,
    },
    {
      id: `${deal.id}-terms`,
      name: "Terms sheet and waterfall.pdf",
      type: "Terms supplement",
      status: "Processed",
      pages: 12,
      processedAt: deal.processedAt,
    },
  ],
});

const fieldDefinitions = [
  ["document_title", "Document title", "Transaction Information", "Offering Circular Supplement", 0.8, "LLM", "Cover page title block"],
  ["series_name", "Series name", "Transaction Information", "Multiclass Mortgage Participation Certificates (Guaranteed), Series 177", 0.8, "LLM", "Cover — Multiclass Certificates, Series"],
  ["issuer_name", "Issuer name", "Transaction Information", "Federal Home Loan Mortgage Corporation", 0.8, "LLM", "Cover — issuer name"],
  ["aggregate_offering_amount", "Aggregate offering amount", "Transaction Information", "$400,000,000", 0.8, "LLM", "Cover page amount above issuer name"],
  ["closing_date", "Closing date", "Transaction Information", "June 27, 1990", 0.8, "LLM", "Front cover — Closing Date"],
  ["payment_date", "Distribution date", "Payment Information", "15th day of each month, commencing August 15, 1990", 0.8, "LLM", "Front cover — Distribution Dates"],
  ["remic_class", "REMIC classes", "Class Information", "177-A, 177-B, 177-C, 177-D, 177-E, 177-F, 177-G, 177-H, 177-I, 177-R", 0.9, "Cover table", "Front cover REMIC Classes table"],
  ["original_balance", "Original certificate balances", "Class Information", "$58.69m to $82.30m across ten classes", 0.9, "Cover table", "Front cover REMIC Classes table"],
  ["principal_type", "Principal type", "Class Information", "SEQ / TAC / SUP/RTL / NPR", 0.9, "Cover table", "Front cover REMIC Classes table"],
  ["class_coupon", "Class coupon", "Class Information", "8.50% to 9.75%; Class 177-I is 0%", 0.9, "Cover table", "Front cover REMIC Classes table"],
  ["interest_type", "Interest type", "Class Information", "FIX for regular classes; NPR for residual and principal-only", 0.9, "Cover table", "Front cover REMIC Classes table"],
  ["cusip_number", "CUSIP number", "Class Information", "Class-level CUSIPs extracted for all ten classes", 0.9, "Cover table", "Front cover REMIC Classes table"],
  ["risk_factors", "Risk factors", "Collateral Information", "Prepayment sensitivity, discount/premium risk, and limited market risk", 0.82, "LLM", "Prepayment and Yield Considerations and Risks"],
  ["assumed_characteristics", "Assumed mortgage characteristics", "Collateral Information", "360-month original term, 354-month remaining term, 9.75% interest rate", 0.8, "LLM", "Assumed Characteristics of the Underlying Mortgage Loans"],
  ["weighted_average_life", "Weighted average life scenarios", "Payment Information", "WAL varies by class and PSA prepayment scenario", 0.75, "WAL table", "Table 4 — Final Payment Dates and Weighted Average Lives"],
  ["denominations_of_certificates", "Certificate denominations", "Transaction Information", "$1 increments for regular classes; $1,000 increments for H and R", 0.9, "Denominations table", "Minimum Principal Amounts and Transfers"],
  ["book_entry_form", "Book-entry form", "Transaction Information", "Federal Reserve book-entry for regular classes; DTC for Class 177-H; certificated for R", 0.8, "LLM", "Book-Entry / Physical Certificates"],
];

const makeExtracts = (dealId: string) => fieldDefinitions.map(([field, label, category, value, confidence, method, source], index) => ({
  id: `${dealId}-extract-${index}`,
  dealId,
  field: field as string,
  label: label as string,
  value,
  category: category as string,
  confidence: confidence as number,
  method: method as string,
  source: source as string,
  status: (confidence as number) >= 0.85 ? "validated" : "review",
}));

const mappings = fieldDefinitions.map(([field, label, category, value, confidence, method, source], index) => ({
  id: `mapping-${index}`,
  sourceField: label as string,
  targetField: index === 2 ? "issuer_name" : index === 7 ? "original_balance" : index === 9 ? "interest_rate" : field as string,
  status: index === 4 || index === 12 ? "pending" : "mapped",
  confidence: confidence as number,
  quality: index === 4 || index === 12 ? "Needs review" : "Validated",
  source: source as string,
  sampleValue: String(value),
}));

const router: IRouter = Router();

router.get("/deals", (req, res) => {
  const query = GetDealsQueryParams.parse(req.query);
  const search = query.search?.toLowerCase();
  const result = deals.filter((deal) =>
    (!query.issuer || deal.issuer === query.issuer) &&
    (!query.status || deal.processingStatus === query.status) &&
    (!search || `${deal.name} ${deal.trustName}`.toLowerCase().includes(search)),
  );
  res.json(GetDealsResponse.parse(result));
});

router.get("/deals/:dealId", (req, res) => {
  const { dealId } = GetDealParams.parse(req.params);
  const deal = deals.find((item) => item.id === dealId);
  if (!deal) {
    res.status(404).json({ error: "Deal not found" });
    return;
  }
  res.json(GetDealResponse.parse(detailFor(deal)));
});

router.get("/extracts", (req, res) => {
  const query = GetExtractsQueryParams.parse(req.query);
  const all = makeExtracts(query.dealId ?? "freddie-k80");
  const search = query.search?.toLowerCase();
  const result = all.filter((field) =>
    !search || `${field.field} ${field.label} ${field.value} ${field.source}`.toLowerCase().includes(search),
  );
  res.json(GetExtractsResponse.parse(result));
});

router.get("/mappings", (req, res) => {
  const query = GetMappingsQueryParams.parse(req.query);
  const search = query.search?.toLowerCase();
  const result = mappings.filter((mapping) =>
    (!query.status || mapping.status === query.status) &&
    (!search || `${mapping.sourceField} ${mapping.targetField ?? ""} ${mapping.sampleValue ?? ""}`.toLowerCase().includes(search)),
  );
  res.json(GetMappingsResponse.parse(result));
});

router.post("/chat", (req, res) => {
  const { question, dealId } = PostChatBody.parse(req.body);
  const lowerQuestion = question.toLowerCase();
  const selectedDeal = deals.find((deal) => deal.id === dealId) ?? deals[0];
  const detail = detailFor(selectedDeal);
  let answer = `I found ${selectedDeal.name} with a ${formatMoney(selectedDeal.totalBalance)} collateral balance and ${selectedDeal.classCount ?? 0} bond classes.`;
  let retrievedRecords = [selectedDeal.name, "Transaction overview", "Collateral summary"];

  if (lowerQuestion.includes("class") && (lowerQuestion.includes("balance") || lowerQuestion.includes("a1"))) {
    const firstClass = detail.classes[0];
    answer = `${firstClass.name} has an original balance of ${formatMoney(firstClass.originalBalance)} and a ${firstClass.coupon} fixed coupon. Its final payment date is ${firstClass.finalPaymentDate}.`;
    retrievedRecords = [selectedDeal.name, `Class ${firstClass.name}`, "Front cover REMIC Classes table"];
  } else if (lowerQuestion.includes("fixed")) {
    const fixedClasses = detail.classes.filter((item) => item.interestType === "FIX").map((item) => item.name).join(", ");
    answer = `The fixed-rate classes are ${fixedClasses}. The uploaded Series 177 extract identifies these as FIX in the cover class table.`;
    retrievedRecords = [selectedDeal.name, "Class Information", "Front cover REMIC Classes table"];
  } else if (lowerQuestion.includes("coupon") || lowerQuestion.includes("wac")) {
    answer = `The weighted average coupon for the underlying mortgage collateral is ${detail.collateral.weightedAverageCoupon}. Class coupons range from ${detail.classes.at(-2)?.coupon ?? "N/A"} to ${detail.classes[0]?.coupon ?? "N/A"} across the extracted classes.`;
    retrievedRecords = [selectedDeal.name, "Collateral Information", "Assumed Characteristics of the Underlying Mortgage Loans"];
  } else if (lowerQuestion.includes("prepay")) {
    answer = `The extract models prepayment sensitivity at 0%, 75%, 150%, 300%, and 450% PSA. Principal payments are especially sensitive for the retail and targeted amortization classes.`;
    retrievedRecords = [selectedDeal.name, "Table 1 — Payments of Principal", "Prepayment and Yield Considerations and Risks"];
  } else if (lowerQuestion.includes("summar")) {
    answer = `${selectedDeal.name} is a ${selectedDeal.dealType} issued by ${selectedDeal.issuer}. The pool is ${formatMoney(selectedDeal.totalBalance)} with a ${detail.collateral.weightedAverageCoupon} weighted average coupon, ${detail.collateral.weightedAverageMaturity} weighted average maturity, and ${detail.collateral.creditEnhancement} of credit enhancement.`;
    retrievedRecords = [selectedDeal.name, "Transaction overview", "Collateral summary", "Distribution waterfall"];
  }

  res.json(PostChatResponse.parse({
    answer,
    confidence: 0.93,
    sources: [detail.transaction.sourceDocument ?? "offering-circular.pdf", "Extracted field schema", "REMIC class table"],
    retrievedRecords,
  }));
});

router.get("/dashboard", (_req, res) => {
  const dashboard = {
    metrics: {
      totalDeals: deals.length,
      totalDocuments: deals.reduce((total, deal) => total + deal.documentCount, 0),
      freddieDeals: deals.filter((deal) => deal.issuer === "Freddie Mac").length,
      fannieDeals: deals.filter((deal) => deal.issuer === "Fannie Mae").length,
      extractionAccuracy: 93.1,
      unmappedFields: mappings.filter((mapping) => mapping.status === "pending").length,
    },
    issuerMix: [{ label: "Freddie Mac", value: 2 }, { label: "Fannie Mae", value: 2 }],
    monthlyVolume: [{ label: "Apr", value: 2 }, { label: "May", value: 3 }, { label: "Jun", value: 2 }, { label: "Jul", value: 4 }, { label: "Aug", value: 3 }, { label: "Sep", value: 4 }],
    poolDistribution: [{ label: "< $750M", value: 1 }, { label: "$750M–$1B", value: 1 }, { label: "$1B–$1.25B", value: 1 }, { label: "> $1.25B", value: 1 }],
    mortgageMix: [{ label: "Multifamily", value: 50 }, { label: "Single-family", value: 50 }],
    recentActivity: deals,
  };
  res.json(GetDashboardResponse.parse(dashboard));
});

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

export default router;