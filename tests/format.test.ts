import {
  extensionOf,
  formatBytes,
  greetingForHour,
  initialOf,
  kindLabel,
  pdfDisplayName,
  sanitizeFileName,
  withExtension,
} from '@/utils/format';

describe('format helpers', () => {
  it('formats byte sizes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(undefined)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1048576)).toBe('1 MB');
  });

  it('sanitizes file names', () => {
    expect(sanitizeFileName('notes: unit 1/2?.pdf')).toBe('notes_ unit 1_2_.pdf');
    expect(sanitizeFileName('   ')).toBe('Untitled');
  });

  it('reads and adds extensions', () => {
    expect(extensionOf('Report.PDF')).toBe('pdf');
    expect(extensionOf('README')).toBe('');
    expect(withExtension('report', 'pdf')).toBe('report.pdf');
    expect(withExtension('report.pdf', '.PDF')).toBe('report.pdf');
    expect(withExtension('report', '')).toBe('report');
  });

  it('builds a scan PDF name from a date', () => {
    expect(pdfDisplayName(new Date(2026, 11, 22, 9, 5))).toBe('Scan_2026-12-22_0905.pdf');
  });

  it('greets by hour of day', () => {
    expect(greetingForHour(8)).toBe('Good morning');
    expect(greetingForHour(13)).toBe('Good afternoon');
    expect(greetingForHour(20)).toBe('Good evening');
  });

  it('derives initials and file kind labels', () => {
    expect(initialOf('ada lovelace')).toBe('A');
    expect(initialOf('')).toBe('S');
    expect(kindLabel('application/pdf', 'scan.pdf')).toBe('PDF');
    expect(kindLabel('application/vnd.ms-powerpoint', 'slides.pptx')).toBe('PPTX');
    expect(kindLabel('text/plain', 'notes.txt')).toBe('TXT');
    expect(kindLabel('', 'mystery')).toBe('FILE');
  });
});
