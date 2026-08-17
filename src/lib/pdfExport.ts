import { jsPDF } from "jspdf";
import type { RoomState } from "./types";

export function exportRoomPdf(state: RoomState): void {
  const { room, questions } = state;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  function checkPageBreak(neededHeight: number) {
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      drawHeader();
    }
  }

  function drawHeader() {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(120, 115, 160);
    doc.text("PICK YOUR BRAIN: LIVE Q&A SESSION REPORT", margin, 12);
    doc.setDrawColor(220, 225, 245);
    doc.setLineWidth(0.3);
    doc.line(margin, 14, pageWidth - margin, 14);
  }

  // --- Cover / Header Banner ---
  doc.setFillColor(79, 70, 229); // Brand Indigo #4F46E5
  doc.roundedRect(margin, y, contentWidth, 34, 3, 3, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  const titleText = doc.splitTextToSize(room.title || "Team Q&A", contentWidth - 14);
  doc.text(titleText[0] || "Team Q&A", margin + 7, y + 12);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(225, 220, 255);
  doc.text(`Room Code: ${room.code.toUpperCase()}   |   Exported: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`, margin + 7, y + 22);

  doc.setFontSize(9);
  doc.setTextColor(254, 215, 170); // Accent soft
  doc.text(`Status: ${room.status.toUpperCase()}   |   Active 30-Day Window`, margin + 7, y + 28);

  y += 42;

  // --- Metrics Summary Cards ---
  const answered = questions.filter((q) => q.status === "answered");
  const open = questions.filter((q) => q.status !== "answered");
  const totalVotes = questions.reduce((acc, q) => acc + q.upvotes, 0);

  const cardWidth = (contentWidth - 6) / 3;
  const metrics = [
    { label: "Total Questions", val: `${questions.length}` },
    { label: "Answered Live", val: `${answered.length}` },
    { label: "Total Upvotes", val: `${totalVotes}` },
  ];

  metrics.forEach((m, idx) => {
    const cx = margin + idx * (cardWidth + 3);
    doc.setFillColor(245, 247, 255);
    doc.setDrawColor(210, 220, 250);
    doc.roundedRect(cx, y, cardWidth, 18, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(30, 27, 75);
    doc.text(m.val, cx + cardWidth / 2, y + 8, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(99, 102, 241);
    doc.text(m.label, cx + cardWidth / 2, y + 14, { align: "center" });
  });

  y += 26;

  // --- Helper to render question list ---
  function renderSection(title: string, items: typeof questions, badgeColor: [number, number, number]) {
    checkPageBreak(16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 27, 75);
    doc.text(title, margin, y);
    y += 6;

    if (items.length === 0) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(130, 130, 160);
      doc.text("No questions in this section.", margin + 4, y);
      y += 10;
      return;
    }

    items.forEach((q, idx) => {
      const author = q.nickname ? q.nickname : "Anonymous";
      const meta = `${author}  •  ${q.upvotes} upvote${q.upvotes === 1 ? "" : "s"}`;
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      const lines = doc.splitTextToSize(`${idx + 1}.  ${q.body}`, contentWidth - 8);
      const boxHeight = Math.max(lines.length * 4.8 + 10, 14);

      checkPageBreak(boxHeight + 4);

      // Card background
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(225, 230, 245);
      doc.setLineWidth(0.25);
      doc.roundedRect(margin, y, contentWidth, boxHeight, 2, 2, "FD");

      // Small status indicator bar on left
      doc.setFillColor(...badgeColor);
      doc.rect(margin, y, 2.5, boxHeight, "F");

      // Question body
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(30, 27, 75);
      doc.text(lines, margin + 6, y + 6);

      // Metadata footer
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(110, 110, 150);
      doc.text(meta, margin + 6, y + boxHeight - 3);

      y += boxHeight + 3;
    });

    y += 4;
  }

  // Render Answered Questions
  renderSection(`Answered Questions (${answered.length})`, answered, [79, 70, 229]);

  // Render Open Questions
  renderSection(`Open / Unanswered Questions (${open.length})`, open, [234, 88, 12]);

  // --- Page Numbering Footer ---
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(140, 140, 170);
    doc.text(
      `Pick Your Brain · Room ${room.code.toUpperCase()} · Page ${i} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" }
    );
  }

  // Save / Download PDF
  const safeTitle = (room.title || "QA")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 25);
  doc.save(`Q&A-Summary-${room.code}-${safeTitle}.pdf`);
}
