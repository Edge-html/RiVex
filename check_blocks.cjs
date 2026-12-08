const XLSX = require("xlsx");
const path = "public/RiVex_All_6_Parameters_One_Sheet.xlsx";
const wb = XLSX.readFile(path);
const ws = wb.Sheets[wb.SheetNames[0]];
const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: null });

// Check each parameter block header
const blocks = [
  { name: "DO", start: 11 },
  { name: "BOD", start: 73 },
  { name: "pH", start: 135 },
  { name: "Temperature", start: 197 },
  { name: "Nitrate", start: 259 },
  { name: "Phosphate", start: 321 },
];

for (const block of blocks) {
  console.log("\n=== " + block.name + " (row " + (block.start+1) + ") ===");
  console.log("Row " + (block.start+1) + ":", JSON.stringify(data[block.start]));
  console.log("Row " + (block.start+2) + ":", JSON.stringify(data[block.start+1]));
  console.log("Row " + (block.start+3) + ":", JSON.stringify(data[block.start+2]));
  console.log("Row " + (block.start+4) + ":", JSON.stringify(data[block.start+3]));
  console.log("Row " + (block.start+5) + ":", JSON.stringify(data[block.start+4]));
  // Find the recorded values header
  for (let i = block.start; i < block.start + 8; i++) {
    if (data[i] && data[i][0] && String(data[i][0]).includes("Recorded")) {
      console.log("Recorded values header at row " + (i+1) + ":", JSON.stringify(data[i]));
      console.log("Column headers at row " + (i+2) + ":", JSON.stringify(data[i+1]));
      // Show first data row
      console.log("First data row at row " + (i+2) + ":", JSON.stringify(data[i+2]));
      break;
    }
  }
}