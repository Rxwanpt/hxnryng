import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { saveParsedWorkbookToDatabase } from "../src/lib/excel-processor";

const prisma = new PrismaClient();

async function main() {
  const excelPath = path.join(
    process.cwd(),
    "Hương T11.2026 Tổng DSKH AUTO ĐÔNG NAMM.xlsx"
  );

  if (!fs.existsSync(excelPath)) {
    throw new Error(`Không tìm thấy file Excel gốc tại: ${excelPath}`);
  }

  console.log("Đang đọc và làm sạch dữ liệu từ file Excel Auto Đông Nam...");
  const start = Date.now();
  const buffer = fs.readFileSync(excelPath);

  const summary = await saveParsedWorkbookToDatabase(prisma, buffer, "replace");
  const elapsed = ((Date.now() - start) / 1000).toFixed(2);

  console.log(`Hoàn tất nạp dữ liệu vào SQLite trong ${elapsed}s!`);
  console.table(summary);
}

main()
  .catch((err) => {
    console.error("Lỗi khi seed dữ liệu:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
