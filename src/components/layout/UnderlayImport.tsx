import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEditorStore } from "@/store/editorStore";
import {
  openPdf,
  readImage,
  renderPdfPage,
  type RenderedPage,
} from "@/utils/pdf";
import { saveUnderlayImage } from "@/services/underlayImages";
import { createId } from "@/utils/id";
import { startUnderlayTool } from "@/modules/underlay/tools";
import type { Vec2 } from "@/types";

const SCALES = [20, 25, 50, 75, 100, 125, 200, 250, 500];

interface Pending {
  file: File;
  pdf: PDFDocumentProxy | null;
  pages: number;
}

/** Center of what is already drawn on the level (where the base lands). */
function landingPoint(): Vec2 {
  const s = useEditorStore.getState();
  const pts: Vec2[] = [];
  for (const el of s.elements) {
    if (el.placement.levelId !== s.activeLevelId) continue;
    const p = el.props;
    if (Array.isArray(p.position)) pts.push(p.position as Vec2);
    if (Array.isArray(p.start)) pts.push(p.start as Vec2, p.end as Vec2);
    if (Array.isArray(p.vertices)) pts.push(...(p.vertices as Vec2[]));
  }
  if (!pts.length) return [0, 0];
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  return [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...zs) + Math.max(...zs)) / 2,
  ];
}

/** "+ Importar PDF ou imagem" button and its options dialog (page, print scale). */
export function UnderlayImportButton() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [page, setPage] = useState(1);
  const [scale, setScale] = useState<number | "calibrar">(50);
  const [busy, setBusy] = useState(false);
  const notify = useEditorStore((s) => s.notify);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setBusy(true);
      if (
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf")
      ) {
        const pdf = await openPdf(file);
        setPending({ file, pdf, pages: pdf.numPages });
        setScale(50);
      } else if (file.type.startsWith("image/")) {
        setPending({ file, pdf: null, pages: 1 });
        setScale("calibrar");
      } else notify("Escolha um arquivo PDF ou uma imagem (PNG/JPG)");
      setPage(1);
    } catch {
      notify("Não foi possível abrir esse arquivo");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      const s = useEditorStore.getState();
      const img: RenderedPage = pending.pdf
        ? await renderPdfPage(pending.pdf, page)
        : await readImage(pending.file);
      // Print scale: paper meters × scale = real meters. Pictures (no paper size) start 20 m wide.
      const realWidth =
        scale !== "calibrar" && img.paperWidth > 0
          ? img.paperWidth * scale
          : img.paperWidth > 0
            ? img.paperWidth * 100
            : 20;
      const key = createId("img");
      await saveUnderlayImage(key, img.blob);
      const baseName = pending.file.name.replace(/\.[^.]+$/, "");
      s.addUnderlay({
        id: createId("base"),
        name: pending.pages > 1 ? `${baseName} · pág. ${page}` : baseName,
        levelId: s.activeLevelId ?? s.levels[0].id,
        imageKey: key,
        pixelWidth: img.width,
        pixelHeight: img.height,
        metersPerPixel: realWidth / img.width,
        position: landingPoint(),
        rotation: 0,
        opacity: 0.6,
        visible: true,
      });
      setPending(null);
      s.requestCamera("top");
      if (scale === "calibrar") {
        startUnderlayTool("underlay.calibrate");
        s.notify(
          "Base importada. Clique nas duas pontas de uma medida conhecida para acertar a escala",
        );
      } else
        s.notify(
          `Base importada na escala 1:${scale}. Se precisar, use "Calibrar escala"`,
        );
    } catch {
      notify("Falha ao ler o PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf,image/png,image/jpeg"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      <li>
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="w-full py-1 pl-7 pr-2 text-left text-xs font-medium text-[var(--color-accent)] hover:bg-[var(--color-bg)] disabled:opacity-50"
        >
          {busy && !pending ? "Abrindo…" : "+ Importar PDF ou imagem"}
        </button>
      </li>

      {pending &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
            onClick={() => !busy && setPending(null)}
          >
            <div
              className="w-[340px] rounded-[var(--radius-lg)] bg-white p-4 shadow-[var(--shadow-md)]"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-sm font-semibold">Importar base</p>
              <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                {pending.file.name}
              </p>

              {pending.pages > 1 && (
                <label className="mt-3 block text-xs font-medium text-[var(--color-text-muted)]">
                  Página ({pending.pages} no arquivo)
                  <select
                    value={page}
                    onChange={(e) => setPage(Number(e.target.value))}
                    className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1.5 text-sm"
                  >
                    {Array.from({ length: pending.pages }, (_, i) => (
                      <option key={i} value={i + 1}>
                        Página {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="mt-3 block text-xs font-medium text-[var(--color-text-muted)]">
                Escala do desenho
                <select
                  value={scale}
                  onChange={(e) =>
                    setScale(
                      e.target.value === "calibrar"
                        ? "calibrar"
                        : Number(e.target.value),
                    )
                  }
                  className="mt-1 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] px-2 py-1.5 text-sm"
                >
                  {pending.pdf &&
                    SCALES.map((s) => (
                      <option key={s} value={s}>
                        1:{s} (como está impresso na prancha)
                      </option>
                    ))}
                  <option value="calibrar">
                    Não sei · calibrar com 2 cliques numa medida
                  </option>
                </select>
              </label>
              <p className="mt-2 text-[11px] leading-snug text-[var(--color-text-muted)]">
                A base entra no pavimento ativo, como fundo para desenhar por
                cima. Depois dá para mover, girar, mudar a transparência e
                calibrar a escala.
              </p>

              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setPending(null)}
                  className="rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void confirm()}
                  className="rounded-[var(--radius-sm)] bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {busy ? "Preparando…" : "Importar"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
