// Decode each same-origin 4×4 atlas once, outside the per-frame draw path.
const cells = new WeakMap<HTMLImageElement, number[]>();

export function safeCell(sheet: HTMLImageElement, index: number) {
  if (!sheet.complete || sheet.naturalWidth !== 512 || sheet.naturalHeight !== 512) return -1;
  let table = cells.get(sheet);
  if (!table) {
    try {
      const surface = document.createElement("canvas");
      surface.width = surface.height = 512;
      const ctx = surface.getContext("2d");
      if (!ctx) return -1;
      ctx.drawImage(sheet, 0, 0);
      const pixels = ctx.getImageData(0, 0, 512, 512).data;
      const usable = Array.from({length:16}, (_, i) => {
        const start = (i % 4) * 128 + Math.floor(i / 4) * 128 * 512;
        let solid = 0;
        for (let y = 0; y < 128; y += 2)
          for (let x = 0; x < 128; x += 2)
            if (pixels[(start + y * 512 + x) * 4 + 3] > 64 && ++solid >= 32) return true;
        return false;
      });
      table = usable.map((ok, i) => {
        if (ok) return i;
        const row = i - i % 4;
        const alternate = usable.slice(row, row + 4).indexOf(true);
        return alternate >= 0 ? row + alternate : usable.indexOf(true);
      });
      cells.set(sheet, table);
    } catch {
      return -1;
    }
  }
  return table[index] ?? table[0];
}
