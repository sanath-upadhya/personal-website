/* The site's calendar: every dated moment, in one list. /calendar/today.js reads it.
   Each moment has an id (its effect in /calendar/effects.js), a name, the part of the page it uses
   (zone) and its dates, written one of three ways:
     on: '01-26' or '12-24..12-25'      the same days every year
     rule: 'last-fri-07' | '4th-thu-11' | 'day-256'   worked out from the calendar
     dates: { 2027: '10-28..10-30', ... }   festivals that follow the moon, and season turns
   Festival dates follow the India calendar (Drik Panchang for India, timeanddate, Karnataka's
   holiday list), and widen to cover both days where sources differ by one. The sources and the
   notes for each year are in the calendar plan. Add the next year's dates before Oct 1: the
   Calendar check on GitHub fails from then on if any moment has none. */
window.CAL_MOMENTS = [
  { id: 'new-year', name: 'New Year', zone: 'sky', on: '01-01' },
  { id: 'sankranti', name: 'Makar Sankranti', zone: 'top', on: '01-14..01-15' },
  { id: 'republic-day', name: 'Republic Day', zone: 'stripe', on: '01-26' },
  { id: 'vasant-panchami', name: 'Vasant Panchami', zone: 'accent', dates: { 2027: '02-11', 2028: '01-31', 2029: '01-19', 2030: '02-07' } },
  { id: 'valentines', name: "Valentine's Day", zone: 'cards', on: '02-14' },
  { id: 'shivaratri', name: 'Maha Shivaratri', zone: 'sky', dates: { 2027: '03-06', 2028: '02-23', 2029: '02-11', 2030: '03-02' } },
  { id: 'pi-day', name: 'Pi Day', zone: 'corner', on: '03-14' },
  // Holi: the first day is Holika Dahan (the bonfire), the rest are colours
  { id: 'holi', name: 'Holi', zone: 'sky', dates: { 2027: '03-21..03-23', 2028: '03-10..03-11', 2029: '02-28..03-01', 2030: '03-19..03-20' } },
  { id: 'spring', name: 'Spring equinox', zone: 'season', season: 'spring', dates: { 2027: '03-20', 2028: '03-19..03-20', 2029: '03-20', 2030: '03-20' } },
  { id: 'april-fools', name: "April Fools'", zone: 'page', on: '04-01' },
  { id: 'ugadi', name: 'Ugadi', zone: 'top', dates: { 2027: '04-07', 2028: '03-27', 2029: '04-14', 2030: '04-03' } },
  { id: 'ram-navami', name: 'Ram Navami', zone: 'stripe', dates: { 2027: '04-15', 2028: '04-03', 2029: '04-22', 2030: '04-12' } },
  { id: 'book-day', name: 'World Book Day', zone: 'page', on: '04-23' },
  { id: 'may-4', name: 'May the 4th', zone: 'text', on: '05-04' },
  { id: 'towel-day', name: 'Towel Day', zone: 'text', on: '05-25' },
  { id: 'oceans-day', name: 'World Oceans Day', zone: 'top', on: '06-08' },
  { id: 'summer', name: 'Summer solstice', zone: 'season', season: 'summer', dates: { 2027: '06-21', 2028: '06-20', 2029: '06-20..06-21', 2030: '06-21' } },
  { id: 'july-4', name: 'Fourth of July', zone: 'footer', on: '07-04' },
  { id: 'moon-landing', name: 'Moon Landing Day', zone: 'text', on: '07-20' },
  { id: 'sysadmin-day', name: 'SysAdmin Day', zone: 'cards', rule: 'last-fri-07' },
  { id: 'raksha-bandhan', name: 'Raksha Bandhan', zone: 'cards', dates: { 2027: '08-17', 2028: '08-05', 2029: '08-23', 2030: '08-13' } },
  { id: 'independence-day', name: 'Independence Day', zone: 'top', on: '08-15' },
  { id: 'janmashtami', name: 'Janmashtami', zone: 'top', dates: { 2027: '08-25', 2028: '08-13', 2029: '09-01', 2030: '08-21' } },
  { id: 'onam', name: 'Onam', zone: 'corner', dates: { 2027: '09-11..09-12', 2028: '08-31..09-01', 2029: '08-21..08-22', 2030: '09-08..09-09' } },
  // Ganesh Chaturthi: Gowri Habba, Chaturthi and the day after
  { id: 'ganesh', name: 'Ganesh Chaturthi', zone: 'footer', dates: { 2027: '09-03..09-05', 2028: '08-22..08-24', 2029: '09-10..09-12', 2030: '08-31..09-02' } },
  { id: 'programmers-day', name: "Programmers' Day", zone: 'text', rule: 'day-256' },
  { id: 'autumn', name: 'Autumn equinox', zone: 'season', season: 'autumn', dates: { 2027: '09-23', 2028: '09-22', 2029: '09-22', 2030: '09-22' } },
  // Navaratri and Dasara: the next-to-last day is Ayudha Puja (Maha Navami), the last Vijayadashami
  { id: 'navaratri', name: 'Navaratri and Dasara', zone: 'footer', dates: { 2027: '09-30..10-10', 2028: '09-19..09-27', 2029: '10-08..10-16', 2030: '09-28..10-06' } },
  // Deepavali: Naraka Chaturdashi, Lakshmi Puja, Bali Padyami
  { id: 'deepavali', name: 'Deepavali', zone: 'footer', dates: { 2027: '10-28..10-30', 2028: '10-16..10-18', 2029: '11-04..11-06', 2030: '10-25..10-27' } },
  { id: 'halloween', name: 'Halloween', zone: 'edges', on: '10-31' },
  { id: 'rajyotsava', name: 'Kannada Rajyotsava', zone: 'stripe', on: '11-01' },
  { id: 'childrens-day', name: "Children's Day", zone: 'cards', on: '11-14' },
  { id: 'thanksgiving', name: 'Thanksgiving', zone: 'sky', rule: '4th-thu-11' },
  { id: 'advent-of-code', name: 'Advent of Code nod', zone: 'stars', on: '12-01..12-25', quiet: true },
  { id: 'holdem-birthday', name: "Hold'em's birthday", zone: 'cards', on: '12-02', born: 2026 },
  { id: 'site-birthday', name: "Site's birthday", zone: 'corner', on: '12-19', born: 2026 },
  { id: 'churn-birthday', name: "Churn of Ages' birthday", zone: 'cards', on: '12-20', born: 2026 },
  { id: 'winter', name: 'Winter solstice', zone: 'season', season: 'winter', dates: { 2026: '12-21', 2027: '12-21..12-22', 2028: '12-21', 2029: '12-21', 2030: '12-21' } },
  { id: 'christmas', name: 'Christmas', zone: 'sky', on: '12-24..12-25' },
  { id: 'new-years-eve', name: "New Year's Eve", zone: 'sky', on: '12-31' },
];

// World Book Day (Apr 23): five books for the terminal's `books` command. It stays off if the list is empty.
window.CAL_BOOKS = [
  'Harry Potter series, J.K. Rowling',
  'Einstein: His Life and Universe, Walter Isaacson',
  'Until the End of Time, Brian Greene',
  "The Contrarian: Peter Thiel and Silicon Valley's Pursuit of Power, Max Chafkin",
  "Remembrance of Earth's Past trilogy, Liu Cixin",
];
