const XLSX = require('xlsx');

const wb = XLSX.readFile('c:/WebSource/cnc-web/ncsheets/UPPER 3D FINISH.xls');
const ws = wb.Sheets[wb.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

console.log('='.repeat(80));
console.log('EXCEL FILE ANALYSIS: UPPER 3D FINISH.xls');
console.log('='.repeat(80));
console.log(`Total Rows: ${data.length}`);
console.log(`Total Columns: ${data[0] ? data[0].length : 0}`);
console.log('');

console.log('HEADER SECTION (First 15 rows):');
console.log('-'.repeat(80));
data.slice(0, 15).forEach((row, i) => {
    console.log(`Row ${i.toString().padStart(2, '0')}:`, JSON.stringify(row));
});

console.log('');
console.log('DATA SECTION (Rows 15-20):');
console.log('-'.repeat(80));
data.slice(15, 20).forEach((row, i) => {
    console.log(`Row ${(i + 15).toString().padStart(2, '0')}:`, JSON.stringify(row));
});

console.log('');
console.log('COLUMN MAPPING (Row 16 - Header Row):');
console.log('-'.repeat(80));
if (data[16]) {
    data[16].forEach((col, idx) => {
        const letter = String.fromCharCode(65 + idx);
        console.log(`Column ${letter} (${idx}): "${col}"`);
    });
}
