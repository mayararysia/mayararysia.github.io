const fs = require("fs");
const qr = require("qrcode-generator");

const pixKey = "2fb4d445-34ef-4a7f-9f89-cb51d23cf297";
const merchantName = "MAYARA RYSIA";
const merchantCity = "MACEIO";

const field = (id, value) => id + String(value.length).padStart(2, "0") + value;

const crc16 = (payload) => {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
};

const merchantAccount = field("00", "br.gov.bcb.pix") + field("01", pixKey);
let payload = "";
payload += field("00", "01");
payload += field("26", merchantAccount);
payload += field("52", "0000");
payload += field("53", "986");
payload += field("58", "BR");
payload += field("59", merchantName);
payload += field("60", merchantCity);
payload += field("62", field("05", "***"));
payload += "6304";
payload += crc16(payload);

const code = qr(0, "M");
code.addData(payload);
code.make();

const svg = code
  .createSvgTag({ cellSize: 6, margin: 3, scalable: true })
  .replace("<svg", '<svg role="img" aria-label="QR Code Pix Mayara Rysia"');

fs.mkdirSync("assets", { recursive: true });
fs.writeFileSync("assets/pix-qrcode.svg", `${svg}\n`, "utf8");
fs.writeFileSync("assets/pix-payload.txt", `${payload}\n`, "utf8");

console.log("Pix QR Code generated at assets/pix-qrcode.svg");
