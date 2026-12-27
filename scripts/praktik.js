const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxt28L60An7LUVUjY4ANTuCG2qcVgJsIJPwEJXCr5qzjx_R5izH-3TFn5wviZXCOjBDzg/exec";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("formPendaftaran");
  const formWrapper = document.getElementById("formWrapper");
  const konfirmasiPage = document.getElementById("konfirmasiPage");
  const ringkasanData = document.getElementById("ringkasanData");
  const linkKonfirmasiWA = document.getElementById("linkKonfirmasiWA");
  const btnDaftarLagi = document.getElementById("btnDaftarLagi");
  const btnSubmit = document.getElementById("btnSubmit");

  const jenjangSelect = document.getElementById("jenjang");
  const kelasInput = document.getElementById("kelas");
  const nomorAdminWA = "6282127899354";

  if (!form) return;

  const batasKelas = {
    pra: { min: 0, max: 0 },
    SD: { min: 1, max: 6 },
    SMP: { min: 7, max: 9 },
    SMA: { min: 10, max: 12 },
  };

  function sinkronkanBatasKelas() {
    if (!jenjangSelect || !kelasInput) return;

    const jenjang = jenjangSelect.value;
    const aturan = batasKelas[jenjang] ?? { min: 0, max: 9 };

    kelasInput.min = String(aturan.min);
    kelasInput.max = String(aturan.max);
    kelasInput.step = "1";

    if (jenjang === "pra") {
      kelasInput.value = "0";
      kelasInput.readOnly = true;
    } else if (jenjang === "") {
      kelasInput.readOnly = false;
    } else {
      kelasInput.readOnly = false;
      if (kelasInput.value !== "") {
        const nilai = Number(kelasInput.value);
        if (nilai < aturan.min) kelasInput.value = String(aturan.min);
        if (nilai > aturan.max) kelasInput.value = String(aturan.max);
      }
    }
  }

  function pasangValidasiBindo(input) {
    if (!input) return;

    const cekValidasi = () => {
      input.setCustomValidity("");
      if (input.validity.valueMissing) {
        input.setCustomValidity("Kolom ini wajib diisi.");
      } else if (input.validity.rangeUnderflow) {
        input.setCustomValidity(`Nilai minimal harus ${input.min}.`);
      } else if (input.validity.rangeOverflow) {
        input.setCustomValidity(`Nilai maksimal harus ${input.max}.`);
      } else if (input.validity.patternMismatch) {
        input.setCustomValidity("Masukkan 10 sampai 13 digit angka (contoh: 081234567890).");
      }
    };

    input.addEventListener("invalid", cekValidasi);
    input.addEventListener("input", () => input.setCustomValidity(""));
    input.addEventListener("change", () => input.setCustomValidity(""));
  }

  pasangValidasiBindo(document.getElementById("nama"));
  pasangValidasiBindo(document.getElementById("sekolah"));
  pasangValidasiBindo(kelasInput);
  pasangValidasiBindo(document.getElementById("phone"));
  pasangValidasiBindo(jenjangSelect);

  jenjangSelect?.addEventListener("change", () => {
    kelasInput.value = "";
    sinkronkanBatasKelas();
  });

  kelasInput?.addEventListener("input", () => {
    if (!jenjangSelect || kelasInput.value === "") return;
    const aturan = batasKelas[jenjangSelect.value] ?? { min: 0, max: 9 };
    const nilai = Number(kelasInput.value);
    if (!Number.isNaN(nilai) && nilai > aturan.max) {
      kelasInput.value = String(aturan.max);
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    sinkronkanBatasKelas();

    if (!form.reportValidity()) return;

    const jenjang = jenjangSelect.value;
    const aturan = batasKelas[jenjang] ?? { min: 0, max: 9 };
    const nilaiKelas = Number(kelasInput.value);

    if (Number.isNaN(nilaiKelas) || nilaiKelas < aturan.min || nilaiKelas > aturan.max) {
      alert(`Untuk jenjang ${jenjang}, kelas harus antara ${aturan.min} sampai ${aturan.max}.`);
      kelasInput.focus();
      return;
    }

    const turnstileResponse = form.querySelector('[name="cf-turnstile-response"]')?.value;
    if (!turnstileResponse) {
      alert("Silakan centang verifikasi keamanan (bukan robot) terlebih dahulu.");
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    const labelJenjang = jenjang === "pra" ? "Pra-Sekolah" : jenjang;

    const payload = {
      nama: String(data.nama || "").trim(),
      sekolah: String(data.sekolah || "").trim(),
      jenjang,
      kelas: nilaiKelas,
      phone: String(data.phone || "").trim(),
      website: String(data.website || "").trim(),
      turnstileToken: turnstileResponse,
    };

    if (btnSubmit) {
      btnSubmit.disabled = true;
      btnSubmit.value = "Menyimpan...";
    }

    try {
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      if (ringkasanData) {
        ringkasanData.innerHTML = `
          <div><strong>Nama:</strong> ${escapeHtml(payload.nama)}</div>
          <div><strong>Asal Sekolah:</strong> ${escapeHtml(payload.sekolah)}</div>
          <div><strong>Jenjang:</strong> ${escapeHtml(labelJenjang)}</div>
          <div><strong>Kelas:</strong> ${escapeHtml(String(payload.kelas))}</div>
          <div class="grid-span-all"><strong>Nomor WA:</strong> ${escapeHtml(payload.phone)}</div>
        `;
      }

      const pesanWA = [
        "Halo Bimbel Rumah Oren, saya ingin konfirmasi pendaftaran dan menanyakan jadwal les:",
        `- Nama: ${payload.nama}`,
        `- Asal Sekolah: ${payload.sekolah}`,
        `- Jenjang/Kelas: ${labelJenjang} Kelas ${payload.kelas}`,
        `- No. WA: ${payload.phone}`,
      ].join("\n");

      if (linkKonfirmasiWA) {
        linkKonfirmasiWA.href = `https://wa.me/${nomorAdminWA}?text=${encodeURIComponent(pesanWA)}`;
      }

      form.reset();
      if (window.turnstile) window.turnstile.reset();
      sinkronkanBatasKelas();

      formWrapper?.classList.add("d-none");
      konfirmasiPage?.classList.remove("d-none");
      konfirmasiPage?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      alert("Gagal mengirim data. Pastikan koneksi internet stabil lalu coba lagi.");
    } finally {
      if (btnSubmit) {
        btnSubmit.disabled = false;
        btnSubmit.value = "Kirim Pendaftaran";
      }
    }
  });

  btnDaftarLagi?.addEventListener("click", () => {
    konfirmasiPage?.classList.add("d-none");
    formWrapper?.classList.remove("d-none");
    if (window.turnstile) window.turnstile.reset();
    document.getElementById("nama")?.focus();
  });

  function escapeHtml(teks) {
    return String(teks)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  sinkronkanBatasKelas();
});
