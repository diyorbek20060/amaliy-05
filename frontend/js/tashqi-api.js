// Tashqi API: Open-Meteo (kalit talab qilmaydi)
const forma = document.getElementById("obhavo-forma");
const shaharInput = document.getElementById("shahar");
const tugma = document.getElementById("qidirish-btn");
const holat = document.getElementById("holat");
const natija = document.getElementById("natija");
// Umumiy so'rov funksiyasi: response.ok tekshiriladi
async function sorov(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Server xatosi: " + res.status);
    return res.json();
}
async function qidir(nom) {
    holat.textContent = "Yuklanmoqda...";
    tugma.disabled = true;
    natija.innerHTML = "";
    try {
        // 1-so'rov: shahar nomidan koordinatalarni topish
        const joy = await sorov(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nom)}&count=1`
        );
        if (!joy.results) throw new Error("Bunday shahar topilmadi");
        const { name, country, latitude, longitude } = joy.results[0];
        // 2-so'rov: shu koordinata bo'yicha ob-havo
        const data = await sorov(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
            `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m&timezone=auto`
        );
        chiqar(`${name}, ${country || ""}`, data.current);
        holat.textContent = "";
    } catch (xato) {
        // TypeError - internet yo'q yoki serverga ulanib bo'lmadi
        holat.textContent = "Xatolik: " +
            (xato instanceof TypeError ? "internet aloqasini tekshiring" : xato.message);
    } finally {
        tugma.disabled = false;
    }
}
function chiqar(joyNomi, h) {
    const maydonlar = [
        ["Harorat", `${h.temperature_2m} °C`],
        ["His qilinishi", `${h.apparent_temperature} °C`],
        ["Namlik", `${h.relative_humidity_2m} %`],
        ["Shamol tezligi", `${h.wind_speed_10m} km/soat`]
    ];
    const karta = document.createElement("article");
    karta.className = "card";
    const sarlavha = document.createElement("h3");
    sarlavha.textContent = joyNomi;
    karta.append(sarlavha);
    maydonlar.forEach(([nom, qiymat]) => {
        const p = document.createElement("p");
        p.textContent = `${nom}: ${qiymat}`;
        karta.append(p);
    });
    natija.append(karta);
}
forma.addEventListener("submit", (e) => {
    e.preventDefault();
    const nom = shaharInput.value.trim();
    if (!nom) {
        holat.textContent = "Shahar nomini kiriting";
        return;
    }
    qidir(nom);
});