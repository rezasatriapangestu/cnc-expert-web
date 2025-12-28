import { read, utils } from 'xlsx';

export interface EnhancedRowData {
    // Basic Info
    programNo: string;          // B17-C17 (merged)
    programName: string;        // D17-F17 (merged)
    planTime: string;           // Z17-AA17 (merged)

    // Tool Data
    toolCategory?: string;      // G17-H17 (merged) - CATEGORY
    toolMethod?: string;        // I17 - METHOD
    toolStock?: number;         // J17 - STOCK
    toolG54?: string;           // K17 - G54
    toolD1?: string;            // L17 - D1
    toolH1?: string;            // M17 - H1
    toolNumber?: string;        // N17-O17 (merged) - Tool No
    toolType?: string;          // P17 - Tool Type
    toolDia?: number;           // Q17 - DIA
    toolRC?: string;            // R17 - R/C
    toolLmin?: number;          // S17 - Lmin

    // Cutting Parameters
    cuttingDepth?: number;      // T17 - Depth Z
    cuttingStep?: number;       // V17 - Step Z
    feedValue?: number;         // W17-X17 (merged) - Feed
    rpm?: number;               // Y17 - RPM
}

export interface ImportResult {
    machine: string;            // G12 (after "M/C : ")
    date: string;               // U12 (after "DATE: ")
    rows: EnhancedRowData[];
}

// Helper to safely parse numeric values
const parseNumeric = (val: any): number | undefined => {
    if (val === null || val === undefined || val === '') return undefined;
    const num = typeof val === 'number' ? val : parseFloat(String(val).replace(/,/g, ''));
    return isNaN(num) ? undefined : num;
};

// Helper to safely get string value
// Helper to convert Excel serial number to HH:MM:SS
const excelSerialToTime = (serial: any): string => {
    if (serial === null || serial === undefined || serial === '') return '00:00:00';
    
    // If already a string in HH:MM:SS format, return as is
    if (typeof serial === 'string' && serial.includes(':')) {
        return serial;
    }
    
    // Convert Excel serial number (fraction of day) to seconds
    const num = typeof serial === 'number' ? serial : parseFloat(String(serial));
    if (isNaN(num)) return '00:00:00';
    
    // Excel stores time as fraction of 24 hours
    const totalSeconds = Math.round(num * 86400); // 86400 = 24 * 60 * 60
    
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    
    return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
};
const parseString = (val: any): string | undefined => {
    if (val === null || val === undefined || val === '') return undefined;
    return String(val).trim();
};

export const parseExcel = async (file: File): Promise<ImportResult> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = read(data, { type: 'array' });
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];

                // Parse as array to get exact cell references
                const allData = utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];

                // 1. Extract Machine from G12 (row index 11, column index 6)
                let machine = '';
                if (allData[11] && allData[11][6]) {
                    const cellVal = String(allData[11][6]);
                    if (cellVal.includes('M/C :') || cellVal.includes('M/C:')) {
                        machine = cellVal.replace(/M\/C\s*:/gi, '').trim();
                    }
                }

                // 2. Extract Date from U12 (row index 11, column index 20)
                let dateStr = '';
                if (allData[11] && allData[11][20]) {
                    const cellVal = String(allData[11][20]);
                    if (cellVal.includes('DATE:')) {
                        const rawDate = cellVal.replace('DATE:', '').trim();
                        const d = new Date(rawDate);
                        if (!isNaN(d.getTime())) {
                            dateStr = d.toISOString().split('T')[0];
                        } else {
                            // Manual parsing for Indonesian months
                            const months: { [key: string]: string } = {
                                'JANUARI': '01', 'FEBRUARI': '02', 'MARET': '03', 'APRIL': '04',
                                'MEI': '05', 'JUNI': '06', 'JULI': '07', 'AGUSTUS': '08',
                                'SEPTEMBER': '09', 'OKTOBER': '10', 'NOVEMBER': '11', 'DESEMBER': '12'
                            };
                            const parts = rawDate.toUpperCase().split(' ');
                            if (parts.length === 3) {
                                const day = parts[0].padStart(2, '0');
                                const month = months[parts[1]] || '01';
                                const year = parts[2];
                                dateStr = `${year}-${month}-${day}`;
                            }
                        }
                    }
                }

                // 3. Parse data rows starting from row 17 (index 16)
                const rows: EnhancedRowData[] = [];

                // Start from row 16 (0-indexed), which is row 17 in Excel
                for (let i = 16; i < allData.length; i++) {
                    const row = allData[i];

                    // Stop if Program No (column B, index 1) is empty
                    if (!row[1]) continue;

                    const rowData: EnhancedRowData = {
                        // Basic Info
                        programNo: parseString(row[1]) || '',           // B (index 1)
                        programName: parseString(row[3]) || '',         // D (index 3) - merged D-F
                        planTime: excelSerialToTime(row[25]),   // Z (index 25) - merged Z-AA

                        // Tool Data
                        toolCategory: parseString(row[6]),              // G (index 6) - merged G-H
                        toolMethod: parseString(row[8]),                // I (index 8)
                        toolStock: parseNumeric(row[9]),                // J (index 9)
                        toolG54: parseString(row[10]),                  // K (index 10)
                        toolD1: parseString(row[11]),                   // L (index 11)
                        toolH1: parseString(row[12]),                   // M (index 12)
                        toolNumber: parseString(row[13]),               // N (index 13) - merged N-O
                        toolType: parseString(row[15]),                 // P (index 15)
                        toolDia: parseNumeric(row[16]),                 // Q (index 16)
                        toolRC: parseString(row[17]),                   // R (index 17)
                        toolLmin: parseNumeric(row[18]),                // S (index 18)

                        // Cutting Parameters
                        cuttingDepth: parseNumeric(row[19]),            // T (index 19)
                        cuttingStep: parseNumeric(row[21]),             // V (index 21)
                        feedValue: parseNumeric(row[22]),               // W (index 22) - merged W-X
                        rpm: parseNumeric(row[24]),                     // Y (index 24)
                    };

                    rows.push(rowData);
                }

                console.log('ðŸ“Š Excel Import Summary:');
                console.log(`  Machine: ${machine}`);
                console.log(`  Date: ${dateStr}`);
                console.log(`  Programs: ${rows.length}`);
                if (rows.length > 0) {
                    console.log(`  Sample row 1:`, {
                        programNo: rows[0].programNo,
                        programName: rows[0].programName,
                        planTime: rows[0].planTime,
                        toolCategory: rows[0].toolCategory,
                        toolMethod: rows[0].toolMethod,
                        toolType: rows[0].toolType,
                        rpm: rows[0].rpm,
                        feedValue: rows[0].feedValue,
                        cuttingDepth: rows[0].cuttingDepth
                    });
                }

                resolve({ machine, date: dateStr, rows });

            } catch (err) {
                console.error('Excel parsing error:', err);
                reject(err);
            }
        };

        reader.onerror = (err) => reject(err);
        reader.readAsArrayBuffer(file);
    });
};




