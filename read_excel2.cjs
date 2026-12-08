const XLSX = require("xlsx");
const path = "public/RiVex_All_6_Parameters_One_Sheet.xlsx";
const wb = XLSX.readFile(path);
const ws = wb.Sheets[wb.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
for (let i = 14; i < 35; i++) {
  console.log("Row " + (i+1) + ":", JSON.stringify(data[i]));
}