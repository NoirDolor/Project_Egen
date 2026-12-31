// Build the self-contained desktop playtest from Vite's production output.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const assets = readdirSync("dist/assets");
function bundle(ext) {
  const paths = assets.filter((f) => f.endsWith(ext));
  if (paths.length !== 1) throw new Error("Expected one " + ext + " bundle");
  return readFileSync("dist/assets/" + paths[0], "utf8");
}
const script = bundle(".js").replaceAll("</script", "<\\/script");
const style = bundle(".css").replace(
  /url\(["']?(\/[^"')]+)["']?\)/g,
  (_, name) => {
    const type = name.endsWith(".webp") ? "image/webp" : "font/woff2";
    return (
      "url(data:" +
      type +
      ";base64," +
      readFileSync("dist" + name).toString("base64") +
      ")"
    );
  },
);
const document = readFileSync("dist/index.html", "utf8")
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => '<script type="module">' + script + "</script>",
  )
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () => "<style>" + style + "</style>",
  );
if (
  document.includes("/assets/") ||
  document.includes("url(/gate") ||
  !document.includes("data:image/webp") ||
  !document.includes("data:font/woff2") ||
  !document.includes("requestPointerLock")
)
  throw new Error("Missing inline assets or input code");
writeFileSync("EGEN.html", document);
console.log("Standalone EGEN.html is ready.");
