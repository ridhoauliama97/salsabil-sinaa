import { describe, expect, it } from "vitest";

import { toCsv, toCsvWith } from "@/lib/csv";

describe("toCsv", () => {
  it("emits a BOM followed by the header row", () => {
    const csv = toCsv(["NIS", "Nama"], [["NIS001", "Ahmad Fauzan"]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.replace("﻿", "").split("\r\n")[0]).toBe("NIS,Nama");
  });

  it("separates rows with CRLF so Excel is happy", () => {
    const csv = toCsv(["A"], [["1"], ["2"]]);
    expect(csv).toContain("\r\n");
  });

  it("quotes values containing a comma", () => {
    const csv = toCsv(["Alamat"], [["Jl. Merdeka, No. 1"]]);
    expect(csv).toContain('"Jl. Merdeka, No. 1"');
  });

  it("doubles embedded quotes", () => {
    const csv = toCsv(["Nama"], [['Ahmad "Fauzan"']]);
    expect(csv).toContain('"Ahmad ""Fauzan"""');
  });

  it("quotes values containing a newline", () => {
    const csv = toCsv(["Catatan"], [["baris satu\nbaris dua"]]);
    expect(csv).toContain('"baris satu\nbaris dua"');
  });

  it("renders null and undefined as empty cells", () => {
    const csv = toCsv(["A", "B"], [[null, undefined]]);
    expect(csv.split("\r\n")[1]).toBe(",");
  });

  // Excel and Sheets execute cells beginning with these characters as formulas.
  it("neutralises formula injection", () => {
    const csv = toCsv(["A", "B", "C", "D"], [["=1+1", "+cmd", "-2", "@SUM"]]);
    const rows = csv.replace("﻿", "").split("\r\n").slice(1);

    expect(rows[0]).toBe("'=1+1,'+cmd,'-2,'@SUM");
  });
});

describe("toCsvWith", () => {
  it("maps rows through the column definitions", () => {
    const rows = [
      { nis: "NIS001", name: "Ahmad" },
      { nis: "NIS002", name: "Siti" },
    ];

    const csv = toCsvWith(
      [
        { header: "NIS", value: (row) => row.nis },
        { header: "Nama", value: (row) => row.name },
      ],
      rows,
    );

    expect(csv.replace("﻿", "")).toBe("NIS,Nama\r\nNIS001,Ahmad\r\nNIS002,Siti");
  });
});
