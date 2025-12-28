import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const fs = require('fs');

try {
    const filePath = 'c:/WebSource/cnc-web/ncsheets/UPPER 3D FINISH.xls';
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    let output = '';
    const data = XLSX.utils.sheet_to_json(sheet, { header: 1 }).slice(0, 25);
    data.forEach((row, idx) => {
        output += `Row ${idx}: ${JSON.stringify(row)}\n`;
    });

    fs.writeFileSync('analysis_result.txt', output);
    console.log('Analysis saved to analysis_result.txt');

} catch (error) {
    console.error('Error:', error.message);
}
