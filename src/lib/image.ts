import { toPng, toJpeg } from "html-to-image";
import { useStore } from "@/store/useStore";

const OPTIONS = {
  cacheBust: true,
  skipFonts: true
};

const SIZE = 256;

const esc = (v: unknown) =>
  String(v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const round = (n: number) => Math.round(n * 1000) / 1000;

function buildNativeSvg(container: HTMLElement): string | null {
  const iconEl = container.querySelector("svg");
  if (!iconEl) return null;
  const { svgSettings: s, customSvg } = useStore.getState();

  const size = num(s.size);
  const half = size / 2;
  const icon = iconEl.cloneNode(true) as SVGSVGElement;
  icon.removeAttribute("style");
  icon.removeAttribute("class");
  icon.setAttribute("width", String(size));
  icon.setAttribute("height", String(size));

  let extraScale = 1;
  if (customSvg) {
    icon.setAttribute("fill", s.fillColor);
    icon.setAttribute("fill-opacity", String(num(s.fillOpacity)));
    icon.setAttribute("stroke", s.svgColor);
    icon.setAttribute("stroke-width", String(num(s.strokeWidth)));
    const vb = icon.getAttribute("viewBox")?.split(" ").map(Number);
    if (vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      extraScale = Math.min(size / vb[2], size / vb[3]);
    }
  }
  const iconMarkup = new XMLSerializer().serializeToString(icon);

  const defs: string[] = [];
  const shadowBlur = num(s.shadowBlur);
  const hasBoxShadow =
    num(s.shadowOffsetX) || num(s.shadowOffsetY) || shadowBlur;
  if (hasBoxShadow) {
    defs.push(
      `<filter id="bs" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="${num(s.shadowOffsetX)}" dy="${num(s.shadowOffsetY)}" stdDeviation="${shadowBlur / 2}" flood-color="${esc(s.shadowColor)}"/></filter>`
    );
  }
  const hasIconShadow =
    num(s.innerShadowX) || num(s.innerShadowY) || num(s.innerShadowBlur);
  if (hasIconShadow) {
    defs.push(
      `<filter id="is" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="${num(s.innerShadowX)}" dy="${num(s.innerShadowY)}" stdDeviation="${num(s.innerShadowBlur)}" flood-color="${esc(s.innerShadowColor)}"/></filter>`
    );
  }
  const blurFilter = (id: string, v: number) =>
    v > 0
      ? (defs.push(
          `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${v}"/></filter>`
        ),
        ` filter="url(#${id})"`)
      : "";
  const bgBlur = blurFilter("bb", num(s.backgroundBlur));
  const iconBlur = blurFilter("ib", num(s.iconBlur));

  const radius = num(s.radius);
  defs.push(
    `<clipPath id="c"><rect width="${SIZE}" height="${SIZE}" rx="${radius}" ry="${radius}"/></clipPath>`
  );

  const tx = SIZE / 2 + num(s.position.x);
  const ty = SIZE / 2 + num(s.position.y);
  const skew = `matrix(1 ${round(Math.tan((num(s.skewY) * Math.PI) / 180))} ${round(Math.tan((num(s.skewX) * Math.PI) / 180))} 1 0 0)`;
  const inner = `translate(${half} ${half}) rotate(${num(s.rotation)}) scale(${num(s.scale) * extraScale}) translate(${-half} ${-half})`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">` +
    `<defs>${defs.join("")}</defs>` +
    `<g${bgBlur}>` +
    `<rect width="${SIZE}" height="${SIZE}" rx="${radius}" ry="${radius}" fill="${esc(s.bgColor)}"${hasBoxShadow ? ' filter="url(#bs)"' : ""}/>` +
    `<g clip-path="url(#c)">` +
    `<g transform="translate(${tx} ${ty}) ${skew} translate(${-half} ${-half})" opacity="${num(s.opacity)}"${iconBlur}>` +
    `<g transform="${inner}"${hasIconShadow ? ' filter="url(#is)"' : ""}>${iconMarkup}</g>` +
    `</g></g></g></svg>`
  );
}

export async function handleDownload(type: "png" | "jpg" | "svg") {
  const container = document.getElementById("svg-container");
  if (!container) return;
  try {
    let dataUrl: string;
    if (type === "svg") {
      const markup = buildNativeSvg(container);
      if (!markup) return;
      dataUrl = URL.createObjectURL(
        new Blob([markup], { type: "image/svg+xml" })
      );
    } else {
      const converters = { png: toPng, jpg: toJpeg };
      dataUrl = await converters[type](container, OPTIONS);
    }

    const link = document.createElement("a");
    link.download = `icon.${type}`;
    link.href = dataUrl;
    link.click();
    if (type === "svg") URL.revokeObjectURL(dataUrl);
  } catch (error) {
    console.error("Error generating image:", error);
  }
}

export async function handleCopyImage() {
  const container = document.getElementById("svg-container");
  if (!container) return;
  try {
    const dataUrl = await toPng(container, OPTIONS);
    const response = await fetch(dataUrl);
    const blob = await response.blob();

    const clipboardItem = new ClipboardItem({ "image/png": blob });
    navigator.clipboard.write([clipboardItem]).catch((err) => {
      console.error("Failed to copy the image: ", err);
    });
  } catch (error) {
    console.error("Error generating image:", error);
  }
}
