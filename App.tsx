// App.tsx
import { useState } from "react";

/** ---- Types ---- **/

type LineItemType =
  | "mulch"
  | "stone"
  | "sod"
  | "turfRemoval"
  | "pavers"
  | "edgestone"
  | "bedEdging"
  | "bedPrep"
  | "weedingLight"
  | "weedingHeavy"
  | "sprinklerZones"
  | "matrixWall"
  | "matrixCap"
  | "pillar"
  | "pillarLight"
  | "wallLight"
  | "transformer"
  | "shrubsInstall"
  | "sprayKill"
  | "gradingSodPrep"
  | "magicSoil"
  | "aeration"
  | "aeroSlicing"
  | "fertilizerApp"
  | "limeApp"
  | "mowingWeekly"
  | "mowingBiweekly"
  | "shrubRemoval"
  | "fiveStarProgram";

type StoneType = "riverRock1in" | "riverRock1to3" | "red34" | "whiteMarble34";

type ShrubRemovalSize =
  | "2ft"
  | "3ft"
  | "4ft"
  | "5ft"
  | "6ft"
  | "7ft"
  | "8ft"
  | "over8ft";

type FiveStarAreaType = "senior" | "renaissance" | "outside" | "other";

interface LineItemInput {
  id: string;
  type: LineItemType;
  label: string;
  areaSqFt?: number;
  lengthLf?: number;
  quantity?: number;
  stoneType?: StoneType;
  shrubSize?: "3g" | "5g" | "10g";
  plantCost?: number;
  shrubRemovalSize?: ShrubRemovalSize;
  baseProgramPrice?: number;
  fiveStarAreaType?: FiveStarAreaType;
}

interface CalculatedLineItem extends LineItemInput {
  price: number;
  description: string;
}

/** ---- Constants ---- **/

const DEFAULT_TAX_RATE = 0.06625;

// Aeration / aero-slicing rate from $295 / 3,500 sq ft
const AERATION_RATE_PER_SQFT = 295 / 3500;

// Fertilizer & lime rate from $75 / 3,500 sq ft
const FERT_RATE_PER_SQFT = 75 / 3500;

/** ---- Helper functions ---- **/

function calculateWeeklyMowing(areaSqFt: number): number {
  if (areaSqFt <= 0) return 0;

  let weekly = 40; // base for <= 3,500 sq ft

  if (areaSqFt > 3500 && areaSqFt <= 7000) {
    const extra = areaSqFt - 3500;
    weekly = 40 + extra * 0.00857;
  } else if (areaSqFt > 7000 && areaSqFt <= 20000) {
    const firstExtra = 3500 * 0.00857;
    const secondExtraSqFt = areaSqFt - 7000;
    const secondExtra = secondExtraSqFt * (25 / 3500);
    weekly = 40 + firstExtra + secondExtra;
  } else if (areaSqFt > 20000) {
    const firstExtra = 3500 * 0.00857;
    const secondExtra = (20000 - 7000) * (25 / 3500);
    const beyond20k = areaSqFt - 20000;
    const beyondExtra = beyond20k * (25 / 3500);
    weekly = 40 + firstExtra + secondExtra + beyondExtra;
  }

  const dollars = Math.floor(weekly);
  const cents = weekly - dollars;
  if (cents > 0.3) return Math.ceil(weekly);
  return dollars;
}

function applyMarkup(subtotal: number): {
  markupRate: number;
  markupAmount: number;
  totalWithMarkup: number;
} {
  let rate = 0.03;
  if (subtotal < 1000) rate = 0.05;
  else if (subtotal < 2000) rate = 0.04;

  const markupAmount = subtotal * rate;
  const totalWithMarkup = subtotal + markupAmount;
  return { markupRate: rate, markupAmount, totalWithMarkup };
}

function calculateLine(
  item: LineItemInput,
  taxRate: number
): CalculatedLineItem {
  let price = 0;
  let desc = "";

  switch (item.type) {
    case "mulch": {
      const area = item.areaSqFt || 0;
      const yards = area / 100;
      const yardsWithWaste = yards * 1.06;
      price = yardsWithWaste * 95;
      desc = `Mulch: ${area.toFixed(
        0
      )} sq ft @2" (~${yardsWithWaste.toFixed(
        2
      )} yds incl. 6% waste) @ $95/yd installed. Includes pre-emergent Barricade.`;
      break;
    }

    case "stone": {
      const area = item.areaSqFt || 0;
      const tons = area / 100;
      let rate = 0;
      let stoneLabel = "";

      switch (item.stoneType) {
        case "riverRock1in":
          rate = 325;
          stoneLabel = '1" river rock';
          break;
        case "red34":
          rate = 325;
          stoneLabel = '3/4" red stone';
          break;
        case "whiteMarble34":
          rate = 350;
          stoneLabel = '3/4" white marble chips';
          break;
        case "riverRock1to3":
        default:
          rate = 350;
          stoneLabel = '1–3" river rock';
          break;
      }

      price = tons * rate;
      desc = `Decorative stone (${stoneLabel}): ${area.toFixed(
        0
      )} sq ft (~${tons.toFixed(
        2
      )} tons) @ $${rate}/ton installed (includes fabric/6-mil poly weed barrier).`;
      break;
    }

    case "sod": {
      const area = item.areaSqFt || 0;
      price = area * 1.05;
      desc = `Sod installation: ${area.toFixed(
        0
      )} sq ft @ $1.05/sq ft (premium tall fescue sod).`;
      break;
    }

    case "turfRemoval": {
      const area = item.areaSqFt || 0;
      price = area * 1.0;
      desc = `Turf/grass removal: ${area.toFixed(0)} sq ft @ $1.00/sq ft.`;
      break;
    }

    case "pavers": {
      const area = item.areaSqFt || 0;
      let rate = 16;
      if (area <= 50) rate = 25;
      else if (area <= 115) rate = 20;
      price = area * rate;
      desc = `Paver installation: ${area.toFixed(
        0
      )} sq ft @ $${rate}/sq ft installed.`;
      break;
    }

    case "edgestone": {
      const lf = item.lengthLf || 0;
      price = lf * 30;
      desc = `Edgestone: ${lf.toFixed(1)} lf @ $30/lf (cemented in).`;
      break;
    }

    case "bedEdging": {
      const lf = item.lengthLf || 0;
      price = lf * 0.5;
      desc = `Bed edging: ${lf.toFixed(1)} lf @ $0.50/lf.`;
      break;
    }

    case "bedPrep": {
      const area = item.areaSqFt || 0;
      price = area * 1.0;
      desc = `Bed prep: ${area.toFixed(0)} sq ft @ $1.00/sq ft.`;
      break;
    }

    case "weedingLight": {
      const area = item.areaSqFt || 0;
      price = area * 0.75;
      desc = `Light bed weeding: ${area.toFixed(0)} sq ft @ $0.75/sq ft.`;
      break;
    }

    case "weedingHeavy": {
      const area = item.areaSqFt || 0;
      price = area * 1.25;
      desc = `Heavy bed weeding: ${area.toFixed(0)} sq ft @ $1.25/sq ft.`;
      break;
    }

    case "sprinklerZones": {
      const zones = item.quantity || 0;
      price = zones * 750 + (zones > 0 ? 550 : 0);
      desc = `Sprinkler system: ${zones} zone(s) @ $750/zone + $550 plumbing connection (per system).`;
      break;
    }

    case "matrixWall": {
      const faceFeet = item.areaSqFt || 0;
      price = faceFeet * 40;
      desc = `Cambridge Matrix wall: ${faceFeet.toFixed(
        1
      )} face-ft @ $40/face-ft installed.`;
      break;
    }

    case "matrixCap": {
      const lf = item.lengthLf || 0;
      price = lf * 27;
      desc = `Matrix 13" double-sided cap blocks: ${lf.toFixed(
        1
      )} lf @ $27/lf installed.`;
      break;
    }

    case "pillar": {
      const qty = item.quantity || 0;
      price = qty * 1200;
      desc = `24x24 pillars (3 ft tall): ${qty} @ $1,200 each installed.`;
      break;
    }

    case "pillarLight": {
      const qty = item.quantity || 0;
      price = qty * 450;
      desc = `Pillar lights: ${qty} @ $450 each installed.`;
      break;
    }

    case "wallLight": {
      const qty = item.quantity || 0;
      price = qty * 175;
      desc = `Wall lights: ${qty} @ $175 each installed.`;
      break;
    }

    case "transformer": {
      const qty = item.quantity || 0;
      price = qty * 200;
      desc = `Transformers: ${qty} @ $200 each installed.`;
      break;
    }

    case "shrubsInstall": {
      const qty = item.quantity || 0;
      const size = item.shrubSize || "3g";
      let plantCost = item.plantCost ?? 0;
      if (!item.plantCost) {
        if (size === "3g") plantCost = 50;
        else if (size === "5g") plantCost = 80;
        else if (size === "10g") plantCost = 200;
      }
      const installCostPer = plantCost * 0.5;
      const perShrubTotal = plantCost + installCostPer;
      price = qty * perShrubTotal;
      desc = `Shrub planting: ${qty} ${size} @ $${plantCost.toFixed(
        2
      )} + $${installCostPer.toFixed(
        2
      )} install (total $${perShrubTotal.toFixed(2)} each).`;
      break;
    }

    case "sprayKill": {
      const area = item.areaSqFt || 0;
      price = area * 0.11;
      desc = `Spray-and-kill existing lawn/vegetation: ${area.toFixed(
        0
      )} sq ft @ $0.11/sq ft.`;
      break;
    }

    case "gradingSodPrep": {
      const area = item.areaSqFt || 0;
      price = area * 0.3;
      desc = `Grading for sod prep: ${area.toFixed(
        0
      )} sq ft @ $0.30/sq ft (grading entire area, correcting drainage, leveling, soil prep).`;
      break;
    }

    case "magicSoil": {
      const area = item.areaSqFt || 0;
      const yards = area / 200;
      price = yards * 140;
      desc = `Magic Soil topdressing: ${area.toFixed(
        0
      )} sq ft (~${yards.toFixed(
        2
      )} yds) @ $140/yd (includes tall fescue seed and starter fertilizer).`;
      break;
    }

    case "aeration": {
      const area = item.areaSqFt || 0;
      price = area * AERATION_RATE_PER_SQFT;
      desc = `Core aeration: ${area.toFixed(
        0
      )} sq ft @ ~$${AERATION_RATE_PER_SQFT.toFixed(
        4
      )}/sq ft (base $295 for 3,500 sq ft).`;
      break;
    }

    case "aeroSlicing": {
      const area = item.areaSqFt || 0;
      price = area * AERATION_RATE_PER_SQFT;
      desc = `Aero-slicing: ${area.toFixed(
        0
      )} sq ft @ ~$${AERATION_RATE_PER_SQFT.toFixed(
        4
      )}/sq ft (vertical grooves ~1.5" apart, ~0.75" deep).`;
      break;
    }

    case "fertilizerApp": {
      const area = item.areaSqFt || 0;
      price = area * FERT_RATE_PER_SQFT;
      desc = `Fertilizer application: ${area.toFixed(
        0
      )} sq ft @ ~$${FERT_RATE_PER_SQFT.toFixed(
        4
      )}/sq ft (base $75 for 3,500 sq ft).`;
      break;
    }

    case "limeApp": {
      const area = item.areaSqFt || 0;
      price = area * FERT_RATE_PER_SQFT;
      desc = `Pelletized lime / Magi-Cal lime application: ${area.toFixed(
        0
      )} sq ft @ ~$${FERT_RATE_PER_SQFT.toFixed(
        4
      )}/sq ft (same rate as fertilizer).`;
      break;
    }

    case "mowingWeekly": {
      const area = item.areaSqFt || 0;
      const weekly = calculateWeeklyMowing(area);
      price = weekly;
      desc = `Weekly mowing: ${area.toFixed(
        0
      )} sq ft, includes mowing, trimming, edging, and blowing (weekly price after graduated structure & rounding).`;
      break;
    }

    case "mowingBiweekly": {
      const area = item.areaSqFt || 0;
      const weekly = calculateWeeklyMowing(area);
      let biWeekly = weekly * 1.3;
      const dollars = Math.floor(biWeekly);
      const cents = biWeekly - dollars;
      if (cents > 0.3) biWeekly = Math.ceil(biWeekly);
      else biWeekly = dollars;
      price = biWeekly;
      desc = `Bi-weekly mowing: ${area.toFixed(
        0
      )} sq ft (30% more than weekly, with same rounding rules).`;
      break;
    }

    case "shrubRemoval": {
      const qty = item.quantity || 0;
      const size = item.shrubRemovalSize || "2ft";
      let perShrub = 0;
      switch (size) {
        case "2ft":
          perShrub = 40;
          break;
        case "3ft":
          perShrub = 50;
          break;
        case "4ft":
          perShrub = 75;
          break;
        case "5ft":
          perShrub = 95;
          break;
        case "6ft":
          perShrub = 125;
          break;
        case "7ft":
          perShrub = 150;
          break;
        case "8ft":
          perShrub = 200;
          break;
        case "over8ft":
          perShrub = 250; // placeholder
          break;
      }
      price = qty * perShrub;
      desc = `Shrub removal (${size}): ${qty} @ $${perShrub.toFixed(
        2
      )} each (includes removal/stump grinding and disposal).`;
      break;
    }

    case "fiveStarProgram": {
      const lawnArea = item.areaSqFt || 0;
      const base = item.baseProgramPrice || 0;
      const tax = base * taxRate;
      const totalSeason = base + tax;
      const apps = 5;
      const perAppBase = apps > 0 ? base / apps : 0;
      const perAppTotal = apps > 0 ? totalSeason / apps : 0;
      const payInFullDiscount = totalSeason * 0.06;
      const payInFullTotal = totalSeason - payInFullDiscount;

      price = totalSeason;

      const areaTypeText =
        item.fiveStarAreaType === "senior"
          ? "Senior community"
          : item.fiveStarAreaType === "renaissance"
          ? "Renaissance/Westlake"
          : item.fiveStarAreaType === "outside"
          ? "Outside area"
          : "Area";

      desc =
        `5-Star Deluxe Lawn Program (${areaTypeText}): Lawn area ~${lawnArea.toFixed(
          0
        )} sq ft.\n` +
        `Base season price (before tax): $${base.toFixed(
          2
        )}; tax (@ ${(taxRate * 100).toFixed(
          3
        )}%): $${tax.toFixed(2)}; total season (with tax): $${totalSeason.toFixed(
          2
        )}.\n` +
        `Approx. per application: $${perAppBase.toFixed(
          2
        )} before tax / $${perAppTotal.toFixed(
          2
        )} with tax (based on 5 main visits).\n` +
        `Pay-in-full discount: 6% ($${payInFullDiscount.toFixed(
          2
        )} off) → pay-in-full total: $${payInFullTotal.toFixed(2)}.\n` +
        `Includes: spring crabgrass/weed control, summer fertilizer & weed control with insect inspections, ` +
        `double-rate fall fertilizer & weed control, winter fertilizer with pelletized lime, ` +
        `one fungus control application as needed, and free service calls.`;
      break;
    }

    default:
      desc = "Unknown item";
  }

  return {
    ...item,
    price,
    description: desc,
  };
}

/** ---- Estimator Component ---- **/

interface EstimatorAppProps {
  onBackToHome?: () => void;
}

function EstimatorApp({ onBackToHome }: EstimatorAppProps) {
  const [customerName, setCustomerName] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobNotes, setJobNotes] = useState("");
  const [items, setItems] = useState<LineItemInput[]>([]);
  const [taxRate, setTaxRate] = useState<number>(DEFAULT_TAX_RATE);

  const addItem = (type: LineItemType) => {
    const id = Math.random().toString(36).slice(2);
    const baseLabel: Record<LineItemType, string> = {
      mulch: "Mulch",
      stone: "Decorative stone",
      sod: "Sod install",
      turfRemoval: "Turf removal",
      pavers: "Pavers",
      edgestone: "Edgestone",
      bedEdging: "Bed edging",
      bedPrep: "Bed prep",
      weedingLight: "Weeding (light)",
      weedingHeavy: "Weeding (heavy)",
      sprinklerZones: "Sprinkler system",
      matrixWall: "Matrix wall",
      matrixCap: "Matrix cap",
      pillar: "Pillars",
      pillarLight: "Pillar lights",
      wallLight: "Wall lights",
      transformer: "Transformers",
      shrubsInstall: "Shrub planting",
      sprayKill: "Spray-and-kill lawn",
      gradingSodPrep: "Grading for sod prep",
      magicSoil: "Magic Soil topdressing",
      aeration: "Core aeration",
      aeroSlicing: "Aero-slicing",
      fertilizerApp: "Fertilizer application",
      limeApp: "Lime application",
      mowingWeekly: "Mowing – Weekly",
      mowingBiweekly: "Mowing – Bi-Weekly",
      shrubRemoval: "Shrub removal",
      fiveStarProgram: "5-Star Deluxe Lawn Program",
    };

    setItems((prev) => [...prev, { id, type, label: baseLabel[type] }]);
  };

  const updateItem = (id: string, changes: Partial<LineItemInput>) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, ...changes } : it))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const calculatedItems = items.map((it) => calculateLine(it, taxRate));
  const subtotal = calculatedItems.reduce((sum, it) => sum + it.price, 0);
  const { markupRate, markupAmount, totalWithMarkup } = applyMarkup(subtotal);
  const taxAmount = totalWithMarkup * taxRate;
  const grandTotal = totalWithMarkup + taxAmount;

  const hasFiveStar = calculatedItems.some(
    (it) => it.type === "fiveStarProgram"
  );

  const fiveStarDescription = hasFiveStar
    ? `
5-Star Deluxe Lawn Program Overview:
• March/April – Fertilizer with pre-emergent crabgrass and weed control
• May/June – Fertilizer with pre-emergent crabgrass and weed control; insect inspection and treatment as needed for chinch bugs and sod webworm
• July/August – Summer fertilizer and weed control; insect inspection with insect control for grubs, chinch bugs, and sod webworms
• Late August/September – Double-rate fall fertilizer and weed control
• October/November – Winter fertilizer and pelletized lime
• One fungus control application as needed
• Free service calls included
• Pay-in-full discount: 6% off the total season price
• Refer-a-friend reward: $10 gift card
`.trim()
    : "";

  const summaryText = `
General Landscaping Inc.
Estimate for: ${customerName || "(Customer Name)"} 
Location: ${jobLocation || "(Job Location)"}

Job notes:
${jobNotes || "(Notes)"} 

Line items:
${calculatedItems
  .map(
    (it) =>
      `- ${it.description.replace(/\n/g, " ")} = $${it.price.toFixed(2)}`
  )
  .join("\n")}

Subtotal (before markup): $${subtotal.toFixed(2)}
Markup (${(markupRate * 100).toFixed(1)}%): $${markupAmount.toFixed(2)}
Subtotal with markup: $${totalWithMarkup.toFixed(2)}
Sales tax (${(taxRate * 100).toFixed(3)}%): $${taxAmount.toFixed(2)}

GRAND TOTAL: $${grandTotal.toFixed(
    2
  )} (plus applicable sales tax if not included above)

${fiveStarDescription ? "\n" + fiveStarDescription : ""}
`.trim();

  return (
    <div
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: 16,
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0 }}>General Landscaping – Estimator</h1>
          <div style={{ fontSize: 12, color: "#555" }}>
            Internal use only • Prices before tax • Markup applied automatically
          </div>
        </div>
        {onBackToHome && (
          <button onClick={onBackToHome} style={{ padding: "6px 12px" }}>
            Home
          </button>
        )}
      </div>

      {/* SETTINGS: Tax rate */}
      <section
        style={{
          marginBottom: 16,
          padding: 10,
          borderRadius: 8,
          border: "1px solid #ddd",
          background: "#f8fafc",
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Settings</h2>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontSize: 14 }}>
            Tax rate (%):
            <input
              type="number"
              step="0.001"
              value={(taxRate * 100).toFixed(3)}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (isNaN(val) || val < 0) {
                  setTaxRate(0);
                } else {
                  setTaxRate(val / 100);
                }
              }}
              style={{ marginLeft: 6, width: 90 }}
            />
          </label>
          <span style={{ fontSize: 12, color: "#555" }}>
            Applies to all line items that include tax (5-Star Program) and the
            final total.
          </span>
        </div>
      </section>

      <section
        style={{
          marginBottom: 24,
          padding: 12,
          borderRadius: 8,
          border: "1px solid #ddd",
          background: "#fafafa",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Job Info</h2>
        <div style={{ display: "grid", gap: 8 }}>
          <label>
            Customer Name:
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={{ width: "100%", marginTop: 4 }}
            />
          </label>
          <label>
            Job Location:
            <input
              type="text"
              value={jobLocation}
              onChange={(e) => setJobLocation(e.target.value)}
              style={{ width: "100%", marginTop: 4 }}
            />
          </label>
          <label>
            Job Notes (use phone voice-to-text here if you like):
            <textarea
              value={jobNotes}
              onChange={(e) => setJobNotes(e.target.value)}
              rows={3}
              style={{ width: "100%", marginTop: 4 }}
            />
          </label>
        </div>
      </section>

      <section
        style={{
          marginBottom: 24,
          padding: 12,
          borderRadius: 8,
          border: "1px solid #ddd",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Add Line Items</h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 8,
            marginBottom: 16,
          }}
        >
          {/* Hardscape / beds */}
          <button onClick={() => addItem("pavers")}>Pavers</button>
          <button onClick={() => addItem("edgestone")}>Edgestone</button>
          <button onClick={() => addItem("matrixWall")}>Matrix Wall</button>
          <button onClick={() => addItem("matrixCap")}>Matrix Cap</button>
          <button onClick={() => addItem("pillar")}>Pillars</button>
          <button onClick={() => addItem("pillarLight")}>Pillar Lights</button>
          <button onClick={() => addItem("wallLight")}>Wall Lights</button>
          <button onClick={() => addItem("transformer")}>Transformers</button>

          <button onClick={() => addItem("mulch")}>Mulch</button>
          <button onClick={() => addItem("stone")}>Decorative Stone</button>
          <button onClick={() => addItem("bedEdging")}>Bed Edging</button>
          <button onClick={() => addItem("bedPrep")}>Bed Prep</button>
          <button onClick={() => addItem("weedingLight")}>
            Weeding – Light
          </button>
          <button onClick={() => addItem("weedingHeavy")}>
            Weeding – Heavy
          </button>

          {/* Planting / removal */}
          <button onClick={() => addItem("shrubsInstall")}>
            Shrub Planting
          </button>
          <button onClick={() => addItem("shrubRemoval")}>
            Shrub Removal
          </button>

          {/* Lawn rebuild */}
          <button onClick={() => addItem("sprayKill")}>Spray & Kill Lawn</button>
          <button onClick={() => addItem("gradingSodPrep")}>
            Grading for Sod
          </button>
          <button onClick={() => addItem("sod")}>Sod Install</button>
          <button onClick={() => addItem("turfRemoval")}>Turf Removal</button>
          <button onClick={() => addItem("magicSoil")}>Magic Soil</button>

          {/* Lawn services */}
          <button onClick={() => addItem("aeration")}>Core Aeration</button>
          <button onClick={() => addItem("aeroSlicing")}>Aero-Slicing</button>
          <button onClick={() => addItem("fertilizerApp")}>
            Fertilizer Application
          </button>
          <button onClick={() => addItem("limeApp")}>Lime Application</button>
          <button onClick={() => addItem("mowingWeekly")}>
            Mowing – Weekly
          </button>
          <button onClick={() => addItem("mowingBiweekly")}>
            Mowing – Bi-Weekly
          </button>

          {/* Irrigation */}
          <button onClick={() => addItem("sprinklerZones")}>
            Sprinkler System
          </button>

          {/* 5-Star Program */}
          <button onClick={() => addItem("fiveStarProgram")}>
            5-Star Lawn Program
          </button>
        </div>

        {calculatedItems.map((item) => (
          <div
            key={item.id}
            style={{
              border: "1px solid #ccc",
              borderRadius: 6,
              padding: 8,
              marginBottom: 8,
              background: "#fff",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong>{item.label}</strong>
              <button onClick={() => removeItem(item.id)}>Remove</button>
            </div>

            {/* Area inputs */}
            {(item.type === "mulch" ||
              item.type === "sod" ||
              item.type === "turfRemoval" ||
              item.type === "pavers" ||
              item.type === "bedPrep" ||
              item.type === "weedingLight" ||
              item.type === "weedingHeavy" ||
              item.type === "matrixWall" ||
              item.type === "sprayKill" ||
              item.type === "gradingSodPrep" ||
              item.type === "magicSoil" ||
              item.type === "aeration" ||
              item.type === "aeroSlicing" ||
              item.type === "fertilizerApp" ||
              item.type === "limeApp" ||
              item.type === "mowingWeekly" ||
              item.type === "mowingBiweekly" ||
              item.type === "fiveStarProgram") && (
              <div style={{ marginTop: 6 }}>
                <label>
                  Area (sq ft):
                  <input
                    type="number"
                    value={item.areaSqFt ?? ""}
                    onChange={(e) =>
                      updateItem(item.id, {
                        areaSqFt: Number(e.target.value) || 0,
                      })
                    }
                    style={{ marginLeft: 4 }}
                  />
                </label>
              </div>
            )}

            {/* Length inputs */}
            {(item.type === "edgestone" ||
              item.type === "bedEdging" ||
              item.type === "matrixCap") && (
              <div style={{ marginTop: 6 }}>
                <label>
                  Length (linear ft):
                  <input
                    type="number"
                    value={item.lengthLf ?? ""}
                    onChange={(e) =>
                      updateItem(item.id, {
                        lengthLf: Number(e.target.value) || 0,
                      })
                    }
                    style={{ marginLeft: 4 }}
                  />
                </label>
              </div>
            )}

            {/* Stone specific */}
            {item.type === "stone" && (
              <>
                <div style={{ marginTop: 6 }}>
                  <label>
                    Area (sq ft):
                    <input
                      type="number"
                      value={item.areaSqFt ?? ""}
                      onChange={(e) =>
                        updateItem(item.id, {
                          areaSqFt: Number(e.target.value) || 0,
                        })
                      }
                      style={{ marginLeft: 4 }}
                    />
                  </label>
                </div>
                <div style={{ marginTop: 6 }}>
                  <label>
                    Stone type:
                    <select
                      value={item.stoneType ?? "riverRock1to3"}
                      onChange={(e) =>
                        updateItem(item.id, {
                          stoneType: e.target.value as StoneType,
                        })
                      }
                      style={{ marginLeft: 4 }}
                    >
                      <option value="riverRock1in">1" river rock ($325/ton)</option>
                      <option value="riverRock1to3">
                        1–3" river rock ($350/ton)
                      </option>
                      <option value="red34">3/4" red stone ($325/ton)</option>
                      <option value="whiteMarble34">
                        3/4" white marble chips ($350/ton)
                      </option>
                    </select>
                  </label>
                </div>
              </>
            )}

            {/* Quantity-based items */}
            {(item.type === "sprinklerZones" ||
              item.type === "pillar" ||
              item.type === "pillarLight" ||
              item.type === "wallLight" ||
              item.type === "transformer" ||
              item.type === "shrubsInstall" ||
              item.type === "shrubRemoval") && (
              <div style={{ marginTop: 6 }}>
                <label>
                  Quantity:
                  <input
                    type="number"
                    value={item.quantity ?? ""}
                    onChange={(e) =>
                      updateItem(item.id, {
                        quantity: Number(e.target.value) || 0,
                      })
                    }
                    style={{ marginLeft: 4 }}
                  />
                </label>
              </div>
            )}

            {/* Shrub install details */}
            {item.type === "shrubsInstall" && (
              <>
                <div style={{ marginTop: 6 }}>
                  <label>
                    Shrub size:
                    <select
                      value={item.shrubSize ?? "3g"}
                      onChange={(e) =>
                        updateItem(item.id, {
                          shrubSize: e.target.value as "3g" | "5g" | "10g",
                        })
                      }
                      style={{ marginLeft: 4 }}
                    >
                      <option value="3g">3-gallon (default $50)</option>
                      <option value="5g">5-gallon (default $80)</option>
                      <option value="10g">10-gallon (default $200)</option>
                    </select>
                  </label>
                </div>
                <div style={{ marginTop: 6 }}>
                  <label>
                    Plant cost (override default, optional):
                    <input
                      type="number"
                      value={item.plantCost ?? ""}
                      onChange={(e) =>
                        updateItem(item.id, {
                          plantCost: Number(e.target.value) || 0,
                        })
                      }
                      style={{ marginLeft: 4 }}
                    />
                  </label>
                </div>
              </>
            )}

            {/* Shrub removal details */}
            {item.type === "shrubRemoval" && (
              <div style={{ marginTop: 6 }}>
                <label>
                  Shrub size:
                  <select
                    value={item.shrubRemovalSize ?? "2ft"}
                    onChange={(e) =>
                      updateItem(item.id, {
                        shrubRemovalSize: e.target.value as ShrubRemovalSize,
                      })
                    }
                    style={{ marginLeft: 4 }}
                  >
                    <option value="2ft">2 ft</option>
                    <option value="3ft">3 ft</option>
                    <option value="4ft">4 ft</option>
                    <option value="5ft">5 ft</option>
                    <option value="6ft">6 ft</option>
                    <option value="7ft">7 ft</option>
                    <option value="8ft">8 ft</option>
                    <option value="over8ft">Over 8 ft (approx)</option>
                  </select>
                </label>
              </div>
            )}

            {/* 5-Star Program specific fields */}
            {item.type === "fiveStarProgram" && (
              <>
                <div style={{ marginTop: 6 }}>
                  <label>
                    Area type:
                    <select
                      value={item.fiveStarAreaType ?? "outside"}
                      onChange={(e) =>
                        updateItem(item.id, {
                          fiveStarAreaType: e.target.value as FiveStarAreaType,
                        })
                      }
                      style={{ marginLeft: 4 }}
                    >
                      <option value="senior">Senior Community</option>
                      <option value="renaissance">Renaissance / Westlake</option>
                      <option value="outside">Outside Area</option>
                      <option value="other">Other / Custom</option>
                    </select>
                  </label>
                </div>
                <div style={{ marginTop: 6 }}>
                  <label>
                    Base season price (before tax):
                    <input
                      type="number"
                      value={item.baseProgramPrice ?? ""}
                      onChange={(e) =>
                        updateItem(item.id, {
                          baseProgramPrice: Number(e.target.value) || 0,
                        })
                      }
                      style={{ marginLeft: 4 }}
                    />
                  </label>
                </div>
              </>
            )}

            <div style={{ marginTop: 8, fontSize: 13, whiteSpace: "pre-wrap" }}>
              <em>{item.description}</em>
            </div>
            <div style={{ marginTop: 4 }}>
              Line total: <strong>${item.price.toFixed(2)}</strong>
            </div>
          </div>
        ))}
      </section>

      <section
        style={{
          marginBottom: 24,
          padding: 12,
          borderRadius: 8,
          border: "1px solid #ddd",
          background: "#fafafa",
        }}
      >
        <h2 style={{ marginTop: 0 }}>Totals</h2>
        <p>
          Subtotal (before markup):{" "}
          <strong>${subtotal.toFixed(2)}</strong>
        </p>
        <p>
          Markup ({(markupRate * 100).toFixed(1)}%):{" "}
          <strong>${markupAmount.toFixed(2)}</strong>
        </p>
        <p>
          Subtotal with markup:{" "}
          <strong>${totalWithMarkup.toFixed(2)}</strong>
        </p>
        <p>
          Sales tax ({(taxRate * 100).toFixed(3)}%):{" "}
          <strong>${taxAmount.toFixed(2)}</strong>
        </p>
        <p style={{ fontSize: 18 }}>
          GRAND TOTAL: <strong>${grandTotal.toFixed(2)}</strong>
        </p>
      </section>

      <section
        style={{
          marginBottom: 24,
          padding: 12,
          borderRadius: 8,
          border: "1px solid #ddd",
        }}
      >
        <h2 style={{ marginTop: 0 }}>
          Copy-Paste Summary for Invoice2Go / Contracts
        </h2>
        <textarea
          value={summaryText}
          readOnly
          rows={16}
          style={{ width: "100%", fontFamily: "monospace" }}
        />
      </section>
    </div>
  );
}

/** ---- Home + Shell ---- **/

export default function App() {
  const [view, setView] = useState<"home" | "estimate">("home");

  if (view === "home") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #0b6623 0%, #2f855a 40%, #f0fff4 100%)",
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
          padding: 16,
        }}
      >
        <div
          style={{
            maxWidth: 420,
            width: "100%",
            background: "rgba(255,255,255,0.96)",
            borderRadius: 16,
            boxShadow: "0 8px 24px rgba(0,0,0,0.18)",
            padding: 24,
          }}
        >
          <h1 style={{ marginTop: 0, marginBottom: 8, textAlign: "center" }}>
            General Landscaping
          </h1>
          <h2
            style={{
              marginTop: 0,
              marginBottom: 16,
              textAlign: "center",
              fontSize: 18,
              color: "#2f855a",
            }}
          >
            Estimator App
          </h2>

          <p style={{ fontSize: 14, color: "#333", marginBottom: 16 }}>
            Use this app to build internal estimates for landscaping, hardscaping,
            irrigation, and the full 5-Star Lawn Care Program using your
            standardized pricing formulas.
          </p>

          <ul
            style={{
              fontSize: 13,
              paddingLeft: 18,
              marginBottom: 20,
              color: "#444",
            }}
          >
            <li>Enter customer and job info</li>
            <li>Add line items (mulch, stone, pavers, sod, walls, etc.)</li>
            <li>Include lawn care services and the 5-Star Program</li>
            <li>Copy the summary directly into Invoice2Go or contracts</li>
          </ul>

          <button
            onClick={() => setView("estimate")}
            style={{
              width: "100%",
              padding: "10px 16px",
              borderRadius: 999,
              border: "none",
              background: "#0b6623",
              color: "#fff",
              fontSize: 16,
              cursor: "pointer",
              marginBottom: 12,
            }}
          >
            Start New Estimate
          </button>

          <div
            style={{
              fontSize: 11,
              color: "#666",
              textAlign: "center",
              marginTop: 4,
            }}
          >
            Internal only • Pricing rules baked in from Master Estimating System
          </div>
        </div>
      </div>
    );
  }

  return <EstimatorApp onBackToHome={() => setView("home")} />;
}
