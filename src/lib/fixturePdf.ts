import { jsPDF } from 'jspdf';
import type {
  DayConfigInput,
  FixtureOptionRecord,
  GeneratedMatchPreview,
  MatchRecord,
  TeamSlot,
  TournamentDay,
  TournamentSummary,
} from '../types/tournament';

interface PdfMatchItem {
  dayNumber: number;
  orderInDay: number;
  scheduledTime: string;
  homeSlot: number;
  awaySlot: number;
  homeScore?: number | null;
  awayScore?: number | null;
  status?:
    | 'scheduled'
    | 'first_half'
    | 'halftime'
    | 'second_half'
    | 'played'
    | 'suspended';
}

interface PdfDayItem {
  dayNumber: number;
  label: string;
  eventDate?: string | null;
  startTime: string;
  endTime: string;
}

export interface ExportFixturePdfOptions {
  tournament: TournamentSummary;
  fixtureLabel: string;
  teamCount: number;
  days: PdfDayItem[];
  matches: PdfMatchItem[];
  teamSlots?: TeamSlot[];
  includeAssignedTeams: boolean;
}

type LineEntry =
  | { kind: 'day'; title: string; meta: string }
  | {
      kind: 'match';
      order: number;
      time: string;
      home: string;
      center: string;
      away: string;
      isPlayed: boolean;
    };

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function fitText(doc: jsPDF, text: string, maxWidth: number): string {
  if (doc.getTextWidth(text) <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 2 && doc.getTextWidth(`${trimmed}…`) > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

/**
 * Generates a minimalist, ink-friendly white-background PDF (no colored boxes/fills)
 * that is mathematically guaranteed to fit on a SINGLE A4 page regardless of team count.
 */
export function exportFixtureToPdf(opts: ExportFixturePdfOptions): void {
  const {
    tournament,
    fixtureLabel,
    teamCount,
    days,
    matches,
    teamSlots = [],
    includeAssignedTeams,
  } = opts;

  const slotMap = new Map<number, TeamSlot>(
    teamSlots.map((s) => [Number(s.slot_number), s]),
  );

  const hasAssignedTeams =
    includeAssignedTeams &&
    teamSlots.some((s) => s.real_name && s.real_name.trim().length > 0);

  const resolveTeamName = (slotNumber: number): string => {
    if (!includeAssignedTeams) return `Equipo ${slotNumber}`;
    const slot = slotMap.get(slotNumber);
    if (!slot || !slot.real_name || !slot.real_name.trim()) {
      return `Equipo ${slotNumber}`;
    }
    return slot.real_name.trim();
  };

  // Build flat ordered list: either single unified list (if no days assigned yet) or grouped by day
  const sortedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);
  const hasAssignedDays = matches.some((m) => m.dayNumber > 0);
  const entries: LineEntry[] = [];

  const pushMatch = (m: PdfMatchItem, fallbackOrder: number) => {
    const isPlayed =
      m.status === 'played' &&
      m.homeScore !== null &&
      m.homeScore !== undefined &&
      m.awayScore !== null &&
      m.awayScore !== undefined;
    const leftCol = m.scheduledTime?.trim()
      ? m.scheduledTime.trim()
      : `#${m.orderInDay || fallbackOrder}`;
    entries.push({
      kind: 'match',
      order: m.orderInDay || fallbackOrder,
      time: leftCol,
      home: resolveTeamName(m.homeSlot),
      center: isPlayed ? `${m.homeScore} - ${m.awayScore}` : 'vs',
      away: resolveTeamName(m.awaySlot),
      isPlayed,
    });
  };

  if (!hasAssignedDays) {
    matches.forEach((m, idx) => pushMatch(m, idx + 1));
  } else {
    for (const day of sortedDays) {
      const dayMatches = matches
        .filter((m) => m.dayNumber === day.dayNumber)
        .sort((a, b) => a.orderInDay - b.orderInDay);
      if (dayMatches.length === 0) continue;

      entries.push({
        kind: 'day',
        title: `${day.label.toUpperCase()}${day.eventDate ? ` · ${day.eventDate}` : ''}`,
        meta: `${dayMatches.length} partidos`,
      });
      dayMatches.forEach((m, idx) => pushMatch(m, idx + 1));
    }

    const unassigned = matches.filter((m) => m.dayNumber === 0);
    if (unassigned.length > 0) {
      entries.push({
        kind: 'day',
        title: 'POR PROGRAMAR',
        meta: `${unassigned.length} partidos`,
      });
      unassigned.forEach((m, idx) => pushMatch(m, idx + 1));
    }
  }

  // Choose page orientation & column count so EVERYTHING always fits on 1 page cleanly
  const totalLines = entries.length;
  const useLandscape = totalLines > 75;
  const doc = new jsPDF({
    orientation: useLandscape ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const marginX = 11;
  const marginTop = 10;
  const marginBottom = 9;

  // Determine optimal number of columns for the matches area
  let numCols = 1;
  if (useLandscape) {
    numCols = totalLines > 150 ? 4 : 3;
  } else if (totalLines > 32) {
    numCols = 2;
  }

  // Minimalist Header (pure white background, crisp text, subtle orange accent line)
  const ACCENT: [number, number, number] = [234, 88, 12]; // #ea580c orange-600
  const INK: [number, number, number] = [17, 24, 39];
  const MUTED: [number, number, number] = [107, 114, 128];
  const LINE: [number, number, number] = [214, 211, 209];

  let y = marginTop + 2;

  // Tournament Name (no top sport/mode tags)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(...INK);
  doc.text(fitText(doc, tournament.name, pageW - marginX * 2), marginX, y);

  y += 4.6;

  // Essential meta line (never duplicates team count)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...MUTED);
  const showCustomLabel =
    fixtureLabel.trim().length > 0 && !/equipo/i.test(fixtureLabel);
  const metaParts = [
    ...(showCustomLabel ? [fixtureLabel.trim()] : []),
    `${teamCount} equipos`,
    `${sortedDays.length} ${sortedDays.length === 1 ? 'jornada' : 'jornadas'}`,
    `${matches.length} partidos`,
  ];
  doc.text(metaParts.join('  ·  '), marginX, y);

  const orgSector = (tournament.organizer_sector || '').trim();
  const orgDel1 = (tournament.organizer_delegate_one || '').trim();
  const orgDel2 = (tournament.organizer_delegate_two || '').trim();

  if (orgSector) {
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    doc.text(
      fitText(doc, `Organiza: ${orgSector}`, pageW - marginX * 2),
      marginX,
      y,
    );
  }

  if (orgDel1) {
    y += 3.6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(
      fitText(doc, `Delegado 1: ${orgDel1}`, pageW - marginX * 2),
      marginX,
      y,
    );
  }

  if (orgDel2) {
    y += 3.6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(
      fitText(doc, `Delegado 2: ${orgDel2}`, pageW - marginX * 2),
      marginX,
      y,
    );
  }

  y += 2.6;
  // Crisp thin orange accent divider under header
  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(0.55);
  doc.line(marginX, y, pageW - marginX, y);
  y += 4.5;

  // Reserve compact bottom block for Participating Teams & Delegates if needed
  const sortedSlots = [...teamSlots].sort(
    (a, b) => Number(a.slot_number) - Number(b.slot_number),
  );
  const rosterCols = useLandscape ? 4 : sortedSlots.length > 8 ? 3 : 2;
  const rosterRows = hasAssignedTeams
    ? Math.ceil(sortedSlots.length / rosterCols)
    : 0;
  const maxLinesPerSlot = hasAssignedTeams
    ? Math.max(
        1,
        ...sortedSlots.map(
          (s) =>
            1 +
            (s.delegate_one?.trim() ? 1 : 0) +
            (s.delegate_two?.trim() ? 1 : 0),
        ),
      )
    : 0;
  const rosterLineH = rosterRows > 4 ? 2.9 : 3.3;
  const rosterBlockH = maxLinesPerSlot * rosterLineH + 1.4;
  let rosterReserveH = 0;
  if (hasAssignedTeams && sortedSlots.length > 0) {
    rosterReserveH = 7.5 + rosterRows * rosterBlockH;
  }

  const footerY = pageH - marginBottom + 2;
  const matchesAreaBottom = pageH - marginBottom - rosterReserveH - 3;
  const availableH = Math.max(40, matchesAreaBottom - y);

  // Split entries across `numCols` columns without leaving a day header alone at the bottom of a column
  const columns: LineEntry[][] = [];
  if (numCols === 1) {
    columns.push(entries);
  } else {
    const targetPerCol = Math.ceil(entries.length / numCols);
    let idx = 0;
    for (let c = 0; c < numCols; c++) {
      if (c === numCols - 1) {
        columns.push(entries.slice(idx));
      } else {
        let end = Math.min(entries.length, idx + targetPerCol);
        // Avoid ending a column on a lonely 'day' header
        if (end > idx && entries[end - 1]?.kind === 'day') {
          end -= 1;
        }
        columns.push(entries.slice(idx, end));
        idx = end;
      }
    }
  }

  const maxLinesInCol = Math.max(1, ...columns.map((c) => c.length));

  // Dynamically compute row height & font size so all rows fit strictly inside `availableH`
  const rawRowH = availableH / maxLinesInCol;
  const rowH = Math.min(7.8, Math.max(3.1, rawRowH));
  const matchFontSize = Math.min(9.2, Math.max(5.4, rowH * 1.38));
  const dayFontSize = Math.min(9.0, Math.max(5.8, matchFontSize * 1.02));

  const colGap = numCols > 1 ? 6 : 0;
  const colW = (pageW - marginX * 2 - colGap * (numCols - 1)) / numCols;

  for (let c = 0; c < columns.length; c++) {
    const colEntries = columns[c];
    const colX = marginX + c * (colW + colGap);
    let cy = y;

    // Subtle vertical separator between columns
    if (c > 0) {
      doc.setDrawColor(...LINE);
      doc.setLineWidth(0.15);
      doc.line(colX - colGap / 2, y - 1, colX - colGap / 2, y + maxLinesInCol * rowH);
    }

    for (let i = 0; i < colEntries.length; i++) {
      const item = colEntries[i];
      const baseline = cy + rowH * 0.7;

      if (item.kind === 'day') {
        // Minimalist day title: orange bold text + thin bottom hairline (no filled box!)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(dayFontSize);
        doc.setTextColor(...ACCENT);
        doc.text(item.title, colX, baseline);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(Math.max(5.2, dayFontSize - 1));
        doc.setTextColor(...MUTED);
        doc.text(item.meta, colX + colW, baseline, { align: 'right' });

        doc.setDrawColor(...ACCENT);
        doc.setLineWidth(0.25);
        doc.line(colX, cy + rowH - 0.5, colX + colW, cy + rowH - 0.5);
      } else {
        // Minimalist match row: Hora | Home vs Away (clean thin divider)
        const timeW = Math.max(11, matchFontSize * 1.65);
        const centerW = Math.max(9, matchFontSize * 1.5);
        const teamsW = colW - timeW - centerW - 2;
        const sideW = teamsW / 2;

        // Time
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(matchFontSize);
        doc.setTextColor(...INK);
        doc.text(item.time, colX, baseline);

        // Home team (right-aligned toward 'vs')
        const homeRightX = colX + timeW + sideW;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...INK);
        doc.text(fitText(doc, item.home, sideW - 1.5), homeRightX, baseline, {
          align: 'right',
        });

        // Center 'vs' or score (subtle orange accent)
        const centerX = homeRightX + centerW / 2 + 1;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(Math.max(5, matchFontSize - 0.6));
        doc.setTextColor(...(item.isPlayed ? ACCENT : MUTED));
        doc.text(item.center, centerX, baseline, { align: 'center' });

        // Away team (left-aligned from 'vs')
        const awayLeftX = homeRightX + centerW + 2;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(matchFontSize);
        doc.setTextColor(...INK);
        doc.text(fitText(doc, item.away, sideW - 1.5), awayLeftX, baseline);

        // Very faint hairline between rows
        doc.setDrawColor(235, 235, 232);
        doc.setLineWidth(0.12);
        doc.line(colX, cy + rowH, colX + colW, cy + rowH);
      }

      cy += rowH;
    }
  }

  // Minimalist Participating Teams & Delegates block at bottom of SAME page (if assigned)
  if (hasAssignedTeams && sortedSlots.length > 0) {
    let ry = matchesAreaBottom + 3;
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.25);
    doc.line(marginX, ry, pageW - marginX, ry);
    ry += 4;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...ACCENT);
    doc.text('EQUIPOS Y DELEGADOS', marginX, ry);
    ry += 3.5;

    const rGap = 5;
    const rColW = (pageW - marginX * 2 - rGap * (rosterCols - 1)) / rosterCols;
    const rFont = Math.min(7.3, Math.max(5.4, rosterLineH * 2.1));

    sortedSlots.forEach((slot, index) => {
      const col = index % rosterCols;
      const row = Math.floor(index / rosterCols);
      const rx = marginX + col * (rColW + rGap);
      let itemY = ry + row * rosterBlockH;

      const teamName = slot.real_name?.trim() || slot.placeholder_name;
      const del1 = slot.delegate_one?.trim();
      const del2 = slot.delegate_two?.trim();

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(rFont);
      doc.setTextColor(...INK);
      doc.text(fitText(doc, `#${slot.slot_number} ${teamName}`, rColW), rx, itemY);

      if (del1) {
        itemY += rosterLineH;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(Math.max(5.2, rFont - 0.5));
        doc.setTextColor(...MUTED);
        doc.text(fitText(doc, `Del. 1: ${del1}`, rColW), rx, itemY);
      }

      if (del2) {
        itemY += rosterLineH;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(Math.max(5.2, rFont - 0.5));
        doc.setTextColor(...MUTED);
        doc.text(fitText(doc, `Del. 2: ${del2}`, rColW), rx, itemY);
      }
    });
  }

  // Minimal footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text(tournament.name, marginX, footerY);
  doc.text('Página 1 de 1', pageW - marginX, footerY, { align: 'right' });

  const modeSuffix = hasAssignedTeams ? 'equipos' : 'bolillos';
  const fileName = `${slugify(tournament.name)}-${slugify(fixtureLabel)}-${modeSuffix}.pdf`;
  doc.save(fileName);
}

export function exportFixtureOptionToPdf(
  tournament: TournamentSummary,
  option: FixtureOptionRecord,
  teamSlots: TeamSlot[] = [],
  includeAssignedTeams = false,
): void {
  exportFixtureToPdf({
    tournament,
    fixtureLabel: option.label,
    teamCount: Number(option.team_count),
    days: option.days_config.map((d: DayConfigInput) => ({
      dayNumber: Number(d.dayNumber),
      label: d.label,
      eventDate: d.eventDate,
      startTime: d.startTime,
      endTime: d.endTime,
    })),
    matches: option.matches_data.map((m: GeneratedMatchPreview) => ({
      dayNumber: Number(m.dayNumber),
      orderInDay: Number(m.orderInDay),
      scheduledTime: m.scheduledTime,
      homeSlot: Number(m.homeSlot),
      awaySlot: Number(m.awaySlot),
    })),
    teamSlots,
    includeAssignedTeams,
  });
}

export function exportOfficialFixtureToPdf(
  tournament: TournamentSummary,
  days: TournamentDay[],
  matches: MatchRecord[],
  teamSlots: TeamSlot[],
  includeAssignedTeams: boolean,
): void {
  exportFixtureToPdf({
    tournament,
    fixtureLabel: 'Fixture Oficial',
    teamCount: Number(tournament.team_count),
    days: days.map((d) => ({
      dayNumber: Number(d.day_number),
      label: d.label,
      eventDate: d.event_date,
      startTime: d.start_time,
      endTime: d.end_time,
    })),
    matches: matches.map((m) => ({
      dayNumber: Number(m.day_number),
      orderInDay: Number(m.order_in_day),
      scheduledTime: m.scheduled_time,
      homeSlot: Number(m.home_slot),
      awaySlot: Number(m.away_slot),
      homeScore: m.home_score,
      awayScore: m.away_score,
      status: m.status,
    })),
    teamSlots,
    includeAssignedTeams,
  });
}
