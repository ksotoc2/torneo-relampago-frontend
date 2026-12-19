import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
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
  status?: 'scheduled' | 'played';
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

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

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

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;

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

  // Header Banner
  doc.setFillColor(11, 17, 23); // #0b1117
  doc.rect(0, 0, pageWidth, 30, 'F');
  doc.setFillColor(16, 185, 129); // #10b981
  doc.rect(0, 30, pageWidth, 1.4, 'F');

  doc.setTextColor(16, 185, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text((tournament.sport || 'CAMPEONATO').toUpperCase(), marginX, 9.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(tournament.name, marginX, 17.5);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const subtitle = `${fixtureLabel}  ·  ${teamCount} equipos  ·  ${days.length} jornada(s)  ·  ${matches.length} partidos`;
  doc.text(subtitle, marginX, 24.5);

  // Mode badge on right
  const badgeText = hasAssignedTeams ? 'EQUIPOS ASIGNADOS' : 'MODO BOLILLOS';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const badgeW = doc.getTextWidth(badgeText) + 7;
  doc.setFillColor(hasAssignedTeams ? 16 : 30, hasAssignedTeams ? 185 : 41, hasAssignedTeams ? 129 : 59);
  doc.roundedRect(pageWidth - marginX - badgeW, 10, badgeW, 6.5, 1.8, 1.8, 'F');
  doc.setTextColor(hasAssignedTeams ? 11 : 248, hasAssignedTeams ? 17 : 250, hasAssignedTeams ? 23 : 252);
  doc.text(badgeText, pageWidth - marginX - badgeW / 2, 14.3, { align: 'center' });

  let cursorY = 37;

  // Organizer Strip (only if organizer sector or delegates are configured)
  const orgSector = (tournament.organizer_sector || '').trim();
  const orgDel1 = (tournament.organizer_delegate_one || '').trim();
  const orgDel2 = (tournament.organizer_delegate_two || '').trim();
  const orgDelegates = [orgDel1, orgDel2].filter(Boolean).join('  /  ');

  if (orgSector || orgDelegates) {
    doc.setFillColor(244, 245, 242);
    doc.setDrawColor(226, 228, 224);
    const boxHeight = orgSector && orgDelegates ? 14 : 9.5;
    doc.roundedRect(marginX, cursorY, pageWidth - marginX * 2, boxHeight, 2, 2, 'FD');

    let lineY = cursorY + 5.8;
    if (orgSector) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text('Organiza:', marginX + 3.5, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text(orgSector, marginX + 20.5, lineY);
      lineY += 5;
    }
    if (orgDelegates) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text('Delegados organizadores:', marginX + 3.5, lineY);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      doc.text(orgDelegates, marginX + 44, lineY);
    }
    cursorY += boxHeight + 6;
  }

  // Day-by-day tables
  const sortedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);

  for (const day of sortedDays) {
    const dayMatches = matches
      .filter((m) => m.dayNumber === day.dayNumber)
      .sort((a, b) => a.orderInDay - b.orderInDay);

    if (dayMatches.length === 0) continue;

    // Avoid orphan day header near page bottom
    if (cursorY > 250) {
      doc.addPage();
      cursorY = 18;
    }

    // Day heading bar
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 17, 23);
    const dayTitle = `${day.label.toUpperCase()}${day.eventDate ? `  ·  ${day.eventDate}` : ''}`;
    doc.text(dayTitle, marginX, cursorY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Horario: ${day.startTime} – ${day.endTime}  (${dayMatches.length} partidos)`,
      pageWidth - marginX,
      cursorY,
      { align: 'right' },
    );

    const rows = dayMatches.map((m) => {
      const isPlayed =
        m.status === 'played' &&
        m.homeScore !== null &&
        m.homeScore !== undefined &&
        m.awayScore !== null &&
        m.awayScore !== undefined;
      return [
        String(m.orderInDay),
        m.scheduledTime,
        resolveTeamName(m.homeSlot),
        isPlayed ? `${m.homeScore} - ${m.awayScore}` : 'vs',
        resolveTeamName(m.awaySlot),
      ];
    });

    autoTable(doc, {
      startY: cursorY + 2.5,
      margin: { left: marginX, right: marginX },
      head: [['#', 'Hora', 'Equipo Local', '', 'Equipo Visitante']],
      body: rows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 },
        textColor: [15, 23, 42],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [11, 17, 23],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 249],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 11, textColor: [100, 116, 139] },
        1: { halign: 'center', cellWidth: 20, fontStyle: 'bold' },
        2: { halign: 'right', fontStyle: 'bold' },
        3: {
          halign: 'center',
          cellWidth: 18,
          fontStyle: 'bold',
          textColor: [16, 185, 129],
        },
        4: { halign: 'left', fontStyle: 'bold' },
      },
    });

    const finalY = (doc as any).lastAutoTable?.finalY ?? cursorY + 20;
    cursorY = finalY + 8;
  }

  // Optional Participating Teams & Delegates Roster (when exported with assigned teams)
  if (hasAssignedTeams) {
    if (cursorY > 235) {
      doc.addPage();
      cursorY = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(11, 17, 23);
    doc.text('EQUIPOS PARTICIPANTES Y DELEGADOS', marginX, cursorY);

    const teamRows = [...teamSlots]
      .sort((a, b) => Number(a.slot_number) - Number(b.slot_number))
      .map((s) => [
        `#${s.slot_number}`,
        s.real_name?.trim() || s.placeholder_name,
        s.delegate_one?.trim() || '—',
        s.delegate_two?.trim() || '—',
      ]);

    autoTable(doc, {
      startY: cursorY + 2.5,
      margin: { left: marginX, right: marginX },
      head: [['Bolillo', 'Equipo', 'Delegado 1', 'Delegado 2']],
      body: teamRows,
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8.5,
        cellPadding: { top: 2.3, bottom: 2.3, left: 3, right: 3 },
        textColor: [15, 23, 42],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: [16, 185, 129],
        textColor: [11, 17, 23],
        fontStyle: 'bold',
        fontSize: 8,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 249],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
        1: { fontStyle: 'bold' },
      },
    });
  }

  // Footer with page numbers
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    const pageH = doc.internal.pageSize.getHeight();
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageH - 12, pageWidth - marginX, pageH - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(tournament.name, marginX, pageH - 7.5);
    doc.text(`Página ${p} de ${pageCount}`, pageWidth - marginX, pageH - 7.5, {
      align: 'right',
    });
  }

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
