
"use strict";

/* =========================================
   ATTENDIFY - JAVASCRIPT
   Absensi, jam, history, filter, dan hapus
========================================= */

const STORAGE_KEY = "attendify_absensi_v3";

let attendanceData = [];

/* 1. MEMUAT DATA */

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        const parsed = saved ? JSON.parse(saved) : [];

        attendanceData = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Gagal membaca data:", error);
        attendanceData = [];
    }
}

function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(attendanceData)
        );
        return true;
    } catch (error) {
        console.error("Gagal menyimpan:", error);
        alert("Penyimpanan gagal. Periksa kapasitas browser.");
        return false;
    }
}

/* 2. FORMAT WAKTU */

function getLocalDate(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatDate(value) {
    const [year, month, day] = value.split("-");

    const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    );

    return date.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

function formatMonth(value) {
    const [year, month] = value.split("-");

    return `${year}-${month}`;
}

function updateClock() {
    const now = new Date();

    document.getElementById("jam").textContent =
        now.toLocaleTimeString("id-ID", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });

    document.getElementById("tanggal").textContent =
        now.toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("headerDate").textContent =
        now.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
}

updateClock();
setInterval(updateClock, 1000);

/* 3. NOTIFIKASI */

function showMessage(message, type) {
    const element = document.getElementById("pesanAbsen");

    element.textContent = message;
    element.className = "message " + type;

    if (type === "success") {
        setTimeout(() => {
            element.textContent = "";
            element.className = "message";
        }, 4000);
    }
}

/* 4. MEMBUAT ID UNIK */

function createID() {
    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {
        return crypto.randomUUID();
    }

    return Date.now() + "-" + Math.random().toString(36).slice(2);
}

/* 5. PROSES ABSENSI */

document.getElementById("attendanceForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const input = document.getElementById("nama");
        const name = input.value.trim();

        if (!name) {
            showMessage("Nama tidak boleh kosong!", "error");
            input.focus();
            return;
        }

        const now = new Date();

        const record = {
            id: createID(),
            name: name,
            date: getLocalDate(now),
            time: now.toLocaleTimeString("id-ID", {
                hour12: false,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            })
        };

        attendanceData.unshift(record);

        if (!saveData()) {
            attendanceData.shift();
            return;
        }

        showMessage(
            "✓ Kehadiran berhasil dicatat. Selamat datang, " + name + "!",
            "success"
        );

        input.value = "";
        updateStatistics();

    });

/* 6. NAVIGASI HALAMAN */

document.querySelectorAll(".nav-btn").forEach(button => {

    button.addEventListener("click", function() {

        const target = this.dataset.page;

        document.querySelectorAll(".nav-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        document.querySelectorAll(".page").forEach(page => {
            page.classList.remove("active");
        });

        this.classList.add("active");

        document.getElementById(target).classList.add("active");

        if (target === "history") {
            renderHistory();
        }
    });

});

/* 7. MENGAMBIL DATA FILTER */

function getFilteredData() {

    const name = document.getElementById("cariNama")
        .value.trim().toLowerCase();

    const from = document.getElementById("dariTanggal").value;
    const until = document.getElementById("sampaiTanggal").value;
    const month = document.getElementById("cariBulan").value;

    return attendanceData.filter(record => {

        const matchName =
            record.name.toLowerCase().includes(name);

        const matchFrom =
            !from || record.date >= from;

        const matchUntil =
            !until || record.date <= until;

        const matchMonth =
            !month || formatMonth(record.date) === month;

        return matchName && matchFrom && matchUntil && matchMonth;
    });
}

/* 8. MEMBUAT CELL TABEL */

function makeCell(value) {
    const td = document.createElement("td");
    td.textContent = value;
    return td;
}

/* 9. MENAMPILKAN HISTORY */

function renderHistory() {

    const tbody = document.getElementById("isiHistory");
    const filtered = getFilteredData();

    tbody.replaceChildren();

    if (filtered.length === 0) {

        const tr = document.createElement("tr");
        const td = document.createElement("td");

        td.colSpan = 6;
        td.className = "empty-row";
        td.textContent = "Belum ada riwayat absensi.";

        tr.appendChild(td);
        tbody.appendChild(tr);

    } else {

        filtered.forEach((record, index) => {

            const tr = document.createElement("tr");

            // Checkbox
            const checkCell = document.createElement("td");
            const check = document.createElement("input");

            check.type = "checkbox";
            check.className = "row-check";
            check.value = record.id;

            check.addEventListener("change", updateSelectAll);

            checkCell.appendChild(check);

            // Data tabel
            const numberCell = makeCell(index + 1);
            const nameCell = makeCell(record.name);
            const dateCell = makeCell(formatDate(record.date));
            const timeCell = makeCell(record.time);

            // Tombol hapus
            const actionCell = document.createElement("td");
            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.className = "row-delete";
            deleteButton.textContent = "Hapus";

            deleteButton.addEventListener("click", () => {
                deleteOne(record.id);
            });

            actionCell.appendChild(deleteButton);

            tr.append(
                checkCell,
                numberCell,
                nameCell,
                dateCell,
                timeCell,
                actionCell
            );

            tbody.appendChild(tr);

        });

    }

    document.getElementById("jumlahData").textContent =
        filtered.length + " dari " + attendanceData.length +
        " data ditampilkan";

    updateSelectAll();
    updateStatistics();
}

/* 10. STATISTIK */

function updateStatistics() {

    const today = getLocalDate();

    const total = attendanceData.length;

    const todayTotal = attendanceData.filter(record =>
        record.date === today
    ).length;

    document.getElementById("total").textContent = total;
    document.getElementById("hariIni").textContent = todayTotal;
}

/* 11. PILIH SEMUA */

function updateSelectAll() {

    const all = [
        ...document.querySelectorAll(".row-check")
    ];

    const selected = all.filter(item => item.checked);

    const selectAll = document.getElementById("pilihSemua");

    selectAll.checked =
        all.length > 0 && selected.length === all.length;

    selectAll.indeterminate =
        selected.length > 0 && selected.length < all.length;
}

document.getElementById("pilihSemua")
    .addEventListener("change", function() {

        document.querySelectorAll(".row-check").forEach(check => {
            check.checked = this.checked;
        });

        updateSelectAll();
    });

/* 12. HAPUS SATU DATA */

function deleteOne(id) {

    if (!confirm("Yakin ingin menghapus riwayat ini?")) {
        return;
    }

    const previous = attendanceData;

    attendanceData = attendanceData.filter(
        record => record.id !== id
    );

    if (!saveData()) {
        attendanceData = previous;
        return;
    }

    renderHistory();
}

/* 13. HAPUS DATA TERPILIH */

document.getElementById("hapusTerpilih")
    .addEventListener("click", function() {

        const selected = [
            ...document.querySelectorAll(".row-check:checked")
        ].map(check => check.value);

        if (selected.length === 0) {
            alert("Pilih minimal satu data terlebih dahulu.");
            return;
        }

        if (!confirm("Hapus " + selected.length + " data terpilih?")) {
            return;
        }

        const previous = attendanceData;
        const ids = new Set(selected);

        attendanceData = attendanceData.filter(
            record => !ids.has(record.id)
        );

        if (!saveData()) {
            attendanceData = previous;
            return;
        }

        renderHistory();
        alert("Data terpilih berhasil dihapus.");
    });

/* 14. HAPUS HASIL FILTER */

document.getElementById("hapusFilter")
    .addEventListener("click", function() {

        const filtered = getFilteredData();

        if (filtered.length === 0) {
            alert("Tidak ada data untuk dihapus.");
            return;
        }

        if (!confirm(
            "Hapus seluruh " + filtered.length +
            " data yang sedang ditampilkan?"
        )) {
            return;
        }

        const previous = attendanceData;

        const ids = new Set(
            filtered.map(record => record.id)
        );

        attendanceData = attendanceData.filter(
            record => !ids.has(record.id)
        );

        if (!saveData()) {
            attendanceData = previous;
            return;
        }

        renderHistory();
        alert("Hasil filter berhasil dihapus.");
    });

/* 15. RESET FILTER */

document.getElementById("resetFilter")
    .addEventListener("click", function() {

        document.getElementById("cariNama").value = "";
        document.getElementById("dariTanggal").value = "";
        document.getElementById("sampaiTanggal").value = "";
        document.getElementById("cariBulan").value = "";

        renderHistory();
    });

/* 16. EVENT PENCARIAN */

[
    "cariNama",
    "dariTanggal",
    "sampaiTanggal",
    "cariBulan"
].forEach(id => {

    const input = document.getElementById(id);

    input.addEventListener(
        id === "cariNama" ? "input" : "change",
        renderHistory
    );

});

/* 17. MULAI APLIKASI */

loadData();
updateClock();
updateStatistics();
renderHistory();

console.log("ATTENDIFY V3 berhasil dijalankan.");
