import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { saveParsedWorkbookToDatabase } from "@/lib/excel-processor";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const modeRaw = String(formData.get("mode") || "merge");
    const mode: "replace" | "merge" =
      modeRaw === "replace" ? "replace" : "merge";

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "Vui lòng chọn file Excel (.xlsx) hợp lệ" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const start = Date.now();
    const summary = await saveParsedWorkbookToDatabase(prisma, buffer, mode);
    const durationMs = Date.now() - start;

    return NextResponse.json({
      ok: true,
      mode,
      durationMs,
      summary,
    });
  } catch (error) {
    console.error("POST /api/excel/import error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `Lỗi khi xử lý file Excel: ${error.message}`
            : "Không thể đọc file Excel. Vui lòng kiểm tra định dạng .xlsx.",
      },
      { status: 500 }
    );
  }
}
