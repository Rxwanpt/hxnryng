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

  const buffer = fs.readFileSync(excelPath);
  await saveParsedWorkbookToDatabase(prisma, buffer, "replace");
}

main()
  .catch((err) => {
    process.stderr.write(`Lỗi khi nạp dữ liệu: ${err?.message || err}\n`);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
