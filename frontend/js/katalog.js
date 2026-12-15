const API_URL = "http://localhost:3000/api/tadbirlar";
let tadbirlar = [];

document.addEventListener("DOMContentLoaded", () => {
    const container = document.getElementById("events-container");
    const qidiruvInput = document.getElementById("search-input");
    const kategoriyaSelect = document.getElementById("category-filter");
    const saralashSelect = document.getElementById("sort-select");
    const elementlarSoni = document.getElementById("count-display");
    const statBlok = document.getElementById("stat-block");
    const holat = document.getElementById("holat");
    const forma = document.getElementById("qoshish-forma");
    const formaXabar = document.getElementById("forma-xabar");

    function statistikaYangila(royxat) {
        const jami = royxat.length;
        const ortacha = jami > 0 ? Math.round(royxat.reduce((acc, t) => acc + t.narx, 0) / jami) : 0;
        const engQimmat = royxat.length > 0
            ? royxat.reduce((max, t) => t.narx > max.narx ? t : max, royxat[0])
            : { nomi: "Yo'q", narx: 0 };

        if (statBlok) {
            statBlok.innerHTML = `
                <p>📊 <strong>Jami topildi:</strong> ${jami} ta tadbir</p>
                <p>💰 <strong>O'rtacha narx:</strong> ${ortacha.toLocaleString()} so'm</p>
                <p>⭐ <strong>Eng qimmat tadbir:</strong> ${engQimmat.nomi} (${engQimmat.narx.toLocaleString()} so'm)</p>
            `;
        }
    }

    function chiqar(royxat) {
        if (!container) return;
        container.innerHTML = "";
        if (royxat.length === 0) {
            container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: #64748b; padding: 30px;">Hech narsa topilmadi</p>`;
            if (elementlarSoni) elementlarSoni.textContent = 0;
            statistikaYangila(royxat);
            return;
        }

        royxat.forEach((t) => {
            const article = document.createElement("article");
            article.className = "card";
            article.dataset.id = t.id;

            const badge = document.createElement("div");
            badge.className = "card-badge";
            badge.textContent = t.kategoriya.toUpperCase();

            const h3 = document.createElement("h3");
            h3.textContent = t.nomi;

            const pDate = document.createElement("p");
            pDate.className = "date";
            pDate.textContent = `📅 Narxi: ${t.narx.toLocaleString()} so'm`;

            const pDesc = document.createElement("p");
            pDesc.className = "desc";
            pDesc.textContent = `Teglar: ${t.teglar.join(", ")}`;

            const ochirishBtn = document.createElement("button");
            ochirishBtn.className = "btn ochirish-btn";
            ochirishBtn.textContent = "O'chirish";
            ochirishBtn.addEventListener("click", () => ochirish(t));

            article.append(badge, h3, pDate, pDesc, ochirishBtn);
            container.append(article);
        });

        if (elementlarSoni) elementlarSoni.textContent = royxat.length;
        statistikaYangila(royxat);
    }

    function filtrlashVaSaralash() {
        let natija = [...tadbirlar];

        const qidiruvMatni = qidiruvInput ? qidiruvInput.value.toLowerCase().trim() : "";
        if (qidiruvMatni) {
            natija = natija.filter((t) => t.nomi.toLowerCase().includes(qidiruvMatni));
        }

        const tanlanganKategoriya = kategoriyaSelect ? kategoriyaSelect.value : "all";
        if (tanlanganKategoriya !== "all") {
            natija = natija.filter((t) => t.kategoriya === tanlanganKategoriya);
        }

        const saralashTuri = saralashSelect ? saralashSelect.value : "";
        if (saralashTuri === "price-asc") {
            natija.sort((a, b) => a.narx - b.narx);
        } else if (saralashTuri === "price-desc") {
            natija.sort((a, b) => b.narx - a.narx);
        } else if (saralashTuri === "name-asc") {
            natija.sort((a, b) => a.nomi.localeCompare(b.nomi));
        }

        chiqar(natija);
    }

    if (qidiruvInput) qidiruvInput.addEventListener("input", filtrlashVaSaralash);
    if (kategoriyaSelect) kategoriyaSelect.addEventListener("change", filtrlashVaSaralash);
    if (saralashSelect) saralashSelect.addEventListener("change", filtrlashVaSaralash);

    function xatoMatni(xato) {
        if (xato instanceof TypeError) {
            return "Serverga ulanib bo'lmadi. Backend ishga tushirilganini tekshiring.";
        }
        return xato.message;
    }

    async function yuklash() {
        holat.textContent = "Yuklanmoqda...";
        try {
            const res = await fetch(API_URL);
            if (!res.ok) throw new Error("Ro'yxatni olib bo'lmadi");
            tadbirlar = await res.json();
            filtrlashVaSaralash();
            holat.textContent = "";
        } catch (xato) {
            holat.textContent = "Xatolik: " + xatoMatni(xato);
        }
    }

    forma.addEventListener("submit", async (e) => {
        e.preventDefault();
        const tugma = forma.querySelector("button");
        const yangi = {
            nomi: document.getElementById("yangi-nomi").value.trim(),
            kategoriya: document.getElementById("yangi-kategoriya").value,
            narx: Number(document.getElementById("yangi-narx").value),
            teglar: document.getElementById("yangi-teglar").value
                .split(",").map((t) => t.trim()).filter((t) => t)
        };
        tugma.disabled = true;
        formaXabar.textContent = "Yuborilmoqda...";
        try {
            const res = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(yangi)
            });
            const javob = await res.json();
            if (!res.ok) throw new Error(javob.xato);
            forma.reset();
            formaXabar.textContent = "Tadbir qo'shildi!";
            await yuklash();
        } catch (xato) {
            formaXabar.textContent = "Xatolik: " + xatoMatni(xato);
        } finally {
            tugma.disabled = false;
        }
    });

    async function ochirish(tadbir) {
        if (!confirm(`"${tadbir.nomi}" o'chirilsinmi?`)) return;
        try {
            const res = await fetch(`${API_URL}/${tadbir.id}`, { method: "DELETE" });
            if (!res.ok) throw new Error((await res.json()).xato);
            await yuklash();
        } catch (xato) {
            holat.textContent = "Xatolik: " + xatoMatni(xato);
        }
    }

    yuklash();
});