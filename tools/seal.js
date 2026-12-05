// © 2026 SAS BELM DEVELOPPEMENT. Chiffre private/audit-pack.json avec le mot de passe unique, vers bundle-audit.enc.json (AES-GCM, PBKDF2 300 000 itérations).
// Usage : node tools/seal.js
// Le mot de passe est demandé à la frappe, sans affichage, et n'est écrit dans aucun fichier.
const fs = require("fs"), crypto = require("crypto"), path = require("path"), readline = require("readline");
const root = path.join(__dirname, "..");

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.indexOf(question) === 0) process.stdout.write(question); }; // n'affiche que l'invite, jamais la frappe
    rl.question(question, (answer) => { rl.close(); process.stdout.write("\n"); resolve(answer); });
  });
}

(async () => {
  const code = (await askHidden("Mot de passe unique : ")).trim();
  const norm = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!norm) { console.error("Aucun mot de passe saisi. Rien n'a été écrit."); process.exit(1); }
  const salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), key = crypto.pbkdf2Sync(norm, salt, 300000, 32, "sha256");
  const c = crypto.createCipheriv("aes-256-gcm", key, iv), data = fs.readFileSync(path.join(root, "private/audit-pack.json"));
  const ct = Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);
  fs.writeFileSync(path.join(root, "bundle-audit.enc.json"), JSON.stringify({ v: 1, it: 300000, salt: salt.toString("base64"), iv: iv.toString("base64"), ct: ct.toString("base64") }));
  console.log("bundle-audit.enc.json écrit (" + ct.length + " octets chiffrés)");
})();
