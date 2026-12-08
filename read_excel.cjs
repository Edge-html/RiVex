const XLSX = require("xlsx");
const path = "public/RiVex_All_6_Parameters_One_Sheet.xlsx";
const wb = XLSX.readFile(path);
console.log("Sheet names:", wb.SheetNames);
const ws = wb.Sheets[wb.SheetNames[0]];
console.log("Range:", ws["!ref"]);
const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });
console.log("Total rows:", data.length);
for (let i = 0; i < 15; i++) {
  console.log("Row " + (i+1) + ":", JSON.stringify(data[i]));
}