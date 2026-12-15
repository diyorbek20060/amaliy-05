const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const app = express();
app.use(cors());
app.use(express.json());
const FAYL = path.join(__dirname, "data.json");
const oqi = () => JSON.parse(fs.readFileSync(FAYL, "utf8"));
const yoz = (d) => fs.writeFileSync(FAYL, JSON.stringify(d, null, 2));
const KATEGORIYALAR = ["konsert", "korgazma", "teatr"];
// Kiritilgan ma'lumotni tekshirish: xato bo'lsa matn, bo'lmasa null qaytaradi
function tekshir({ nomi, kategoriya, narx }) {
    if (typeof nomi !== "string" || !nomi.trim()) return "nomi majburiy";
    if (!KATEGORIYALAR.includes(kategoriya)) return "kategoriya: konsert, korgazma yoki teatr";
    if (typeof narx !== "number" || !(narx > 0)) return "narx musbat son bo'lishi kerak";
    return null;
}
// Faqat ruxsat etilgan maydonlardan obyekt yasash
function tadbirYasash(id, body) {
    return {
        id,
        nomi: body.nomi.trim(),
        kategoriya: body.kategoriya,
        narx: body.narx,
        mavjud: body.mavjud !== false,
        teglar: Array.isArray(body.teglar) ? body.teglar.map(String) : []
    };
}
// 1. Ro'yxat + qidiruv (?q=matn)
app.get("/api/tadbirlar", (req, res) => {
    const q = String(req.query.q || "").toLowerCase().trim();
    const royxat = oqi().filter((t) => t.nomi.toLowerCase().includes(q));
    res.json(royxat);
});
// 2. Bitta tadbir
app.get("/api/tadbirlar/:id", (req, res) => {
    const tadbir = oqi().find((t) => t.id === Number(req.params.id));
    if (!tadbir) return res.status(404).json({ xato: "Tadbir topilmadi" });
    res.json(tadbir);
});
// 3. Yangi tadbir qo'shish
app.post("/api/tadbirlar", (req, res) => {
    const body = req.body || {};
    const xato = tekshir(body);
    if (xato) return res.status(400).json({ xato });
    const data = oqi();
    const yangi = tadbirYasash(Date.now(), body);
    data.push(yangi);
    yoz(data);
    res.status(201).json(yangi);
});
// 4. Tadbirni to'liq yangilash
app.put("/api/tadbirlar/:id", (req, res) => {
    const data = oqi();
    const i = data.findIndex((t) => t.id === Number(req.params.id));
    if (i === -1) return res.status(404).json({ xato: "Tadbir topilmadi" });
    const body = req.body || {};
    const xato = tekshir(body);
    if (xato) return res.status(400).json({ xato });
    data[i] = tadbirYasash(data[i].id, body);
    yoz(data);
    res.json(data[i]);
});
// 5. O'chirish
app.delete("/api/tadbirlar/:id", (req, res) => {
    const data = oqi();
    const qolgan = data.filter((t) => t.id !== Number(req.params.id));
    if (qolgan.length === data.length) {
        return res.status(404).json({ xato: "Tadbir topilmadi" });
    }
    yoz(qolgan);
    res.json({ xabar: "Tadbir o'chirildi" });
});
// Noto'g'ri yozilgan JSON yuborilsa
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ xato: "JSON formati noto'g'ri" });
    }
    next(err);
});
app.listen(3000, () => console.log("Server: http://localhost:3000"));