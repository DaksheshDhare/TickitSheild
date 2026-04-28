import { deriveQRToken } from "@/hooks/useDynamicQR";
import { formatTicketTimestamp, formatTicketDate, formatTicketTime } from "@/lib/ticketTimestamp";                                                              import { jsPDF } from "jspdf";
import CryptoJS from "crypto-js";
/* =========================
   TYPES
========================= */

export interface TicketPDFData {
  ticketId: string;
  qrSecret: string;
  eventName: string;
  eventDate: string;
  venue: string;
  tierName: string;
  price: number;
  purchaseTx: string;
  tokenId: string;
  ownerWallet: string;
  purchasedAt: string;
  eventCode: string;
  imageUrl?: string | null;
  eventLocation?: string | null;
}

/* =========================
   UTILITIES
========================= */

function encryptValue(value: string) {
  return "ENC-" + CryptoJS.SHA256(value).toString().substring(0, 10).toUpperCase
();                                                                             }

function generateSerial(eventCode: string, ticketId: string) {
  return `TS-${eventCode}-${ticketId.slice(0, 6)}`;
}

async function qrToDataURL(content: string) {
  const QRCode = await import("qrcode");
  return QRCode.default.toDataURL(content, { width: 300 });
}

/* =========================
   THEME COLORS
========================= */
const COLORS = {
  primary: "#1BA6A6",      // Teal
  secondary: "#7ED4D4",    // Light teal
  accent: "#CFEFEF",       // Very light teal
  surface: "#F5F7F8",      // Light gray surface
  text: "#1F2933",         // Dark text
  textMuted: "#647787",    // Muted text
  border: "#E8EAED",       // Light border
  success: "#22863A",      // Green
  white: "#FFFFFF",
};

/* =========================
   IMAGE HANDLER WITH FALLBACK
========================= */

/**
 * Enhanced image loading with retries and fallback
 */
async function imageToDataURL(url?: string | null): Promise<string | null> {    
  if (!url || url.trim() === "") return null;

  try {
    const cacheUrl = url.includes("?") ? `${url}&t=${Date.now()}` : `${url}?t=${
Date.now()}`;                                                                   
    // Attempt 1: Direct fetch -> blob -> base64
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(cacheUrl, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 0) {
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        });
      }
    }
  } catch (fetchErr) {
    console.warn("[PDF] Fetch base64 fallback failed. Attempting DOM Canvas render...", fetchErr);                                                                }

  // Attempt 2: DOM Canvas fallback if cross-origin response lacks headers      
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = "Anonymous";

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;

        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(null);

        ctx.drawImage(img, 0, 0);

        try {
          resolve(canvas.toDataURL("image/jpeg", 0.9));
        } catch (e) {
          console.warn("[PDF] Canvas taint blocked dataURL export:", e);        
          resolve(null);
        }
      };

      img.onerror = () => resolve(null);

      const cacheUrl = url.includes("?") ? `${url}&t=${Date.now()}` : `${url}?t=
${Date.now()}`;                                                                       img.src = cacheUrl;
    } catch {
      resolve(null);
    }
  });
}

/* =========================
   HELPER FUNCTIONS
========================= */

/**
 * Convert hex color to RGB
 */
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [0, 0, 0];
  return [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)];                                                                           }

/**
 * Set fill color from hex
 */
function setFillColorFromHex(doc: jsPDF, hex: string) {
  const [r, g, b] = hexToRgb(hex);
  doc.setFillColor(r, g, b);
}

/**
 * Set text color from hex
 */
function setTextColorFromHex(doc: jsPDF, hex: string) {
  const [r, g, b] = hexToRgb(hex);
  doc.setTextColor(r, g, b);
}

/**
 * Draw a horizontal divider line
 */
function drawDivider(doc: jsPDF, x: number, y: number, width: number, color: string = COLORS.border, thickness = 0.3) {
  const [r, g, b] = hexToRgb(color);
  doc.setDrawColor(r, g, b);
  doc.setLineWidth(thickness);
  doc.line(x, y, x + width, y);
}

/**
 * Truncate text to fit in available width
 */
function truncateText(text: string, maxLength: number): string {
  if (text.length > maxLength) {
    return text.slice(0, maxLength - 3) + "...";
  }
  return text;
}

/* =========================
   MAIN PDF GENERATOR
========================= */

export async function generateTicketPDF(ticket: TicketPDFData) {
  // Validate required data
  if (!ticket.eventName || !ticket.venue) {
    throw new Error("Invalid ticket data: Missing event name or venue");        
  }

  console.log("[PDF] Starting PDF generation for ticket:", ticket.ticketId);    

  try {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const PAGE_W = 210;
    const PAGE_H = 297;
    const margin = 15;

    //
    //
    const cardX = margin;
    const cardY = 15;
    const cardW = PAGE_W - margin * 2;
    const contentPadding = 10;
    const contentX = cardX + contentPadding;
    const contentW = cardW - contentPadding * 2;

    // Background
    setFillColorFromHex(doc, COLORS.surface);
    doc.rect(0, 0, PAGE_W, PAGE_H, "F");

    //
    //
    doc.roundedRect(cardX, cardY, cardW, 270, 6, 6, "F");

    // Add subtle border shadow
    const [r, g, b] = hexToRgb(COLORS.border);
    doc.setDrawColor(r, g, b);
    doc.setLineWidth(0.5);
    doc.roundedRect(cardX, cardY, cardW, 270, 6, 6);

    let y = cardY + 5;

    //
    //
    // Top accent bar - more prominent
    setFillColorFromHex(doc, COLORS.primary);
    doc.rect(cardX, y, cardW, 3, "F");
    y += 4;

    // Event image banner (38mm height)
    console.log("[PDF] Loading event image from:", ticket.imageUrl);
    const imageData = await imageToDataURL(ticket.imageUrl);

    if (imageData) {
      try {
        console.log("[PDF] Image loaded successfully, adding to PDF");

        let imgFormat = "JPEG";
        if (imageData.startsWith("data:image/png")) imgFormat = "PNG";
        else if (imageData.startsWith("data:image/webp")) imgFormat = "WEBP";   

        doc.addImage(imageData, imgFormat, contentX, y, contentW, 38);
      } catch (imgErr) {
        console.warn("[PDF] Failed to add image to PDF, omitting banner", imgErr
);                                                                                    }
    } else {
      console.log("[PDF] No image available, omitting banner");
    }

    y += 42; // Move down past the banner

    // Event Name
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.text);
    const splitEventName = doc.splitTextToSize(ticket.eventName, contentW);
    doc.text(splitEventName, contentX, y);
    y += splitEventName.length * 6 + 4; // adjust y based on text length

    const badgeY = y;

    // CONFIRMED badge
    setFillColorFromHex(doc, COLORS.success);
    doc.roundedRect(contentX, badgeY, 24, 6.5, 1, 1, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.white);
    doc.text("CONFIRMED", contentX + 12, badgeY + 4.2, { align: "center" });    

    // Tier badge
    setFillColorFromHex(doc, COLORS.primary);
    doc.roundedRect(contentX + 27, badgeY, 26, 6.5, 1, 1, "F");
    setTextColorFromHex(doc, COLORS.white);
    const tierTruncated = truncateText(ticket.tierName.toUpperCase(), 10);      
    doc.text(tierTruncated, contentX + 40, badgeY + 4.2, { align: "center" });  

    y += 11;

    //
    //
    drawDivider(doc, contentX, y, contentW);
    y += 6;

    const qrStartY = y;
    // QR Code container with background
    setFillColorFromHex(doc, COLORS.accent);
    const qrContainerHeight = 56;
    doc.roundedRect(contentX, qrStartY - 2, contentW, qrContainerHeight, 4, 4, "F");                                                                       
    console.log("[PDF] Generating QR code");
    const qrPayload = JSON.stringify({
      ticketId: ticket.ticketId,
      secret: ticket.qrSecret,
    });

    const qrCode = await qrToDataURL(qrPayload);
    const qrSize = 42;
    const qrX = cardX + cardW / 2 - qrSize / 2;

    try {
      doc.addImage(qrCode, "PNG", qrX, qrStartY, qrSize, qrSize);
      console.log("[PDF] QR code added successfully");
    } catch (qrErr) {
      console.warn("[PDF] Failed to add QR code:", qrErr);
    }

    const qrTextY = qrStartY + qrSize + 6;

    // QR info text - improved styling
    doc.setFontSize(8);
    setTextColorFromHex(doc, COLORS.primary);
    doc.setFont("helvetica", "normal");
    doc.text("Scan for entry \u2022 Refreshes every 30 seconds", cardX + cardW / 2, qrTextY, {                                                                                 align: "center",
      maxWidth: contentW
    });

    // Move y safely below the QR container
    y = qrStartY + qrContainerHeight + 8;

    // SECTION 3: EVENT DETAILS - IMPROVED LAYOUT
    //
    drawDivider(doc, contentX, y, contentW);
    y += 6;

    // Date and Time - improved styling
    const eventDate = formatTicketDate(ticket.eventDate);
    const eventTime = formatTicketTime(ticket.eventDate);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.textMuted);
    doc.text("EVENT DATE & TIME", contentX, y);

    y += 4;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.primary);
    doc.text(`${eventDate}`, contentX, y);

    y += 4.5;
    doc.setFontSize(10);
    setTextColorFromHex(doc, COLORS.text);
    doc.text(`${eventTime}`, contentX, y);

    y += 7;

    // Venue and Location - improved styling
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.textMuted);
    doc.text("VENUE & LOCATION", contentX, y);

    y += 4;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    setTextColorFromHex(doc, COLORS.text);

    const venueTruncated = truncateText(ticket.venue, 35);
    doc.text(venueTruncated, contentX, y);

    if (ticket.eventLocation) {
      y += 4.5;
      doc.setFontSize(9);
      const locationTruncated = truncateText(ticket.eventLocation, 35);
      doc.text(locationTruncated, contentX, y);
      y += 6;
    } else {
      y += 6;
    }

    //
    //
    drawDivider(doc, contentX, y, contentW);
    y += 6;

    // Two-column grid layout with better spacing
    const col1X = contentX;
    const col2X = contentX + contentW / 2 + 4;
    const gridColWidth = contentW / 2 - 4;

    // Row 1: Ticket ID and Price
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.textMuted);
    doc.text("TICKET ID", col1X, y);
    doc.text("PRICE", col2X, y);

    y += 4;
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.primary);

    const ticketIdShort = truncateText(ticket.ticketId, 14);
    doc.text(ticketIdShort, col1X, y);

    const priceText = `ETH ${ticket.price.toLocaleString()}`;
    doc.text(priceText, col2X, y);

    y += 6;

    // Row 2: Issued At and Token ID
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    setTextColorFromHex(doc, COLORS.textMuted);
    doc.text("ISSUED AT", col1X, y);
    doc.text("TOKEN ID", col2X, y);

    y += 4;
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    setTextColorFromHex(doc, COLORS.text);

    // Clean up the timestamp if it has "Booked on:" prefix
    let issuedAtText = ticket.purchasedAt;
    if (issuedAtText.startsWith("Booked on: ")) {
      issuedAtText = issuedAtText.substring("Booked on: ".length);
    }
    const issuedAtFormatted = formatTicketTimestamp(issuedAtText);

    doc.text(issuedAtFormatted, col1X, y);

    const tokenIdShort = truncateText(ticket.tokenId, 14);
    doc.text(tokenIdShort, col2X, y);

    y += 8;

    //
    //
    drawDivider(doc, contentX, y, contentW);
    y += 5;

    const serial = generateSerial(ticket.eventCode, ticket.ticketId);

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    setTextColorFromHex(doc, COLORS.textMuted);

    // Serial, Wallet, TX info with better spacing
    const walletShort = `${ticket.ownerWallet.slice(0, 8)}...${ticket.ownerWallet.slice(-6)}`;
    const txShort = `${ticket.purchaseTx.slice(0, 12)}...`;

    // Add dividing line between footer items for clarity
    const footerLineY = y + 1;

    doc.text(`Serial: ${serial}`, contentX, y);
    y += 3.5;
    doc.text(`Wallet: ${walletShort}`, contentX, y);
    y += 3.5;
    doc.text(`TX: ${txShort}`, contentX, y);

    y += 7;

    //
    //
    drawDivider(doc, contentX, y, contentW);
    y += 4;

    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    setTextColorFromHex(doc, COLORS.primary);
    doc.text(
      "This NFT ticket is secured on the Ethereum blockchain. QR code updates every 30s.",
      cardX + cardW / 2,
      y,
      { align: "center", maxWidth: contentW }
    );

    // Save PDF
    const filename = `Ticket-${ticket.ticketId}.pdf`;
    doc.save(filename);

    console.log("[PDF] Ticket PDF generated successfully:", {
      filename,
      ticketId: ticket.ticketId,
      eventName: ticket.eventName,
      serial,
    });

    return doc;
  } catch (error) {
    console.error("[PDF] Critical error during PDF generation:", error);        
    throw new Error(`PDF generation failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}

