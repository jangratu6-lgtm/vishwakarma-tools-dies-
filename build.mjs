import fs from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "index.html");
let html = fs.readFileSync(file, "utf8");

const css = `
/* Original machine photographs remain unchanged; only their presentation gains subtle 3D depth. */
.photo-depth-3d {
  transform: perspective(1100px) rotateX(var(--photo-rx, 0deg)) rotateY(var(--photo-ry, 0deg)) translateZ(0);
  transform-style: preserve-3d;
  backface-visibility: hidden;
  will-change: transform, filter;
  transition: transform 260ms cubic-bezier(.2,.7,.2,1), filter 260ms ease;
  filter: drop-shadow(0 14px 18px rgba(7,27,53,.16));
}
.photo-depth-3d.photo-depth-active {
  filter: drop-shadow(0 22px 26px rgba(7,27,53,.24)) saturate(1.035);
}
@media (hover: none) {
  .photo-depth-3d { filter: drop-shadow(0 10px 14px rgba(7,27,53,.16)); }
}
@media (prefers-reduced-motion: reduce) {
  .photo-depth-3d { transition: none !important; }
}
`;

const script = `
/* Never replace, redraw, crop, or alter source photos: pointer movement only adds perspective. */
(() => {
  const photos = Array.from(document.querySelectorAll("img")).filter(img => !img.closest(".brand"));
  photos.forEach(img => {
    img.classList.add("photo-depth-3d");
    img.addEventListener("pointermove", event => {
      if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = img.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = (event.clientX - r.left) / r.width - 0.5;
      const y = (event.clientY - r.top) / r.height - 0.5;
      img.style.setProperty("--photo-rx", (-y * 4.2).toFixed(2) + "deg");
      img.style.setProperty("--photo-ry", (x * 4.2).toFixed(2) + "deg");
      img.classList.add("photo-depth-active");
    });
    const reset = () => {
      img.style.setProperty("--photo-rx", "0deg");
      img.style.setProperty("--photo-ry", "0deg");
      img.classList.remove("photo-depth-active");
    };
    img.addEventListener("pointerleave", reset);
    img.addEventListener("pointercancel", reset);
  });
})();
`;

if (!html.includes("photo-depth-3d")) {
  if (!html.includes("</style>") || !html.includes("</body>")) {
    throw new Error("Expected original homepage style/body markers were not found");
  }
  html = html.replace("</style>", css + "\n</style>");
  html = html.replace("</body>", '<script id="original-photo-depth-3d">\n' + script + '\n</script>\n</body>');
  fs.writeFileSync(file, html);
}
const imageCount = (html.match(/data:image\/(?:png|jpe?g|webp);base64,/gi) || []).length;
console.log("Preserved embedded source images:", imageCount);
console.log("Added image-preserving 3D pointer effect:", html.includes("photo-depth-3d"));
