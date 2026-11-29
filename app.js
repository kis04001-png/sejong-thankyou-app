// 1) 아래 두 값을 선생님의 Supabase 프로젝트 값으로 바꿔 주세요.
// 공개용 publishable/anon 키만 넣습니다. service_role 키나 OpenAI 키는 절대 넣지 마세요.
const SUPABASE_URL = "https://rjguwirpyivpoxdnhouy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6k5y6GxVC6zRGQ_c6CVfBA__NMVYAQA";
const BUCKET = "thank-you-letters";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const nameInput = document.getElementById("studentName");
const photoInput = document.getElementById("letterPhoto");
const consent = document.getElementById("consent");
const sendBtn = document.getElementById("sendBtn");
const statusEl = document.getElementById("status");
const previewWrap = document.getElementById("previewWrap");
const preview = document.getElementById("preview");
const writePanel = document.getElementById("writePanel");
const replyPanel = document.getElementById("replyPanel");
let selectedFile = null;

function setStatus(message, isError=false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}
function updateButton() {
  sendBtn.disabled = !(nameInput.value.trim() && selectedFile && consent.checked);
}
nameInput.addEventListener("input", updateButton);
consent.addEventListener("change", updateButton);

photoInput.addEventListener("change", () => {
  selectedFile = photoInput.files?.[0] || null;
  if (selectedFile) {
    if (!selectedFile.type.startsWith("image/")) {
      selectedFile = null;
      photoInput.value = "";
      setStatus("사진 파일을 선택해 주세요.", true);
    } else if (selectedFile.size > 12 * 1024 * 1024) {
      selectedFile = null;
      photoInput.value = "";
      setStatus("사진은 12MB 이하로 선택해 주세요.", true);
    } else {
      preview.src = URL.createObjectURL(selectedFile);
      previewWrap.classList.remove("hidden");
      setStatus("사진이 준비됐어요. 내용을 확인하고 보내 주세요.");
    }
  } else {
    previewWrap.classList.add("hidden");
  }
  updateButton();
});

document.getElementById("removePhoto").addEventListener("click", () => {
  photoInput.value = "";
  selectedFile = null;
  preview.removeAttribute("src");
  previewWrap.classList.add("hidden");
  setStatus("");
  updateButton();
});

async function makeSmallerImage(file) {
  const imageUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = imageUrl;
    await img.decode();
    const maxSide = 1800;
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

sendBtn.addEventListener("click", async () => {
  if (!selectedFile || !nameInput.value.trim() || !consent.checked) return;
  sendBtn.disabled = true;
  setStatus("편지를 올리고 있어요. 잠시만 기다려 주세요.");
  try {
    const compressed = await makeSmallerImage(selectedFile);
    const filePath = `${crypto.randomUUID()}.jpg`;
    const { error: uploadError } = await supabaseClient.storage
      .from(BUCKET)
      .upload(filePath, compressed, { contentType: "image/jpeg", upsert: false });
    if (uploadError) throw uploadError;

    setStatus("세종대왕님이 편지를 읽고 계세요...");
    const { data, error } = await supabaseClient.functions.invoke("thank-you-letter", {
      body: { studentName: nameInput.value.trim(), imagePath: filePath }
    });
    if (error) throw error;
    if (!data?.reply) throw new Error("답장 내용을 받지 못했어요.");

    document.getElementById("replyText").textContent = data.reply;
    document.getElementById("replyTitle").textContent = `${nameInput.value.trim()}에게 보내는 답장`;
    writePanel.classList.add("hidden");
    replyPanel.classList.remove("hidden");
    setStatus("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (err) {
    console.error("편지 전송 오류:", err);
    setStatus("전송 중 문제가 생겼어요. " + (err?.message || "잠시 후 다시 시도해 주세요."), true);
    sendBtn.disabled = false;
  }
});

document.getElementById("writeAgain").addEventListener("click", () => {
  nameInput.value = "";
  photoInput.value = "";
  consent.checked = false;
  selectedFile = null;
  previewWrap.classList.add("hidden");
  replyPanel.classList.add("hidden");
  writePanel.classList.remove("hidden");
  updateButton();
  window.scrollTo({ top: 0, behavior: "smooth" });
});

if (SUPABASE_PUBLISHABLE_KEY.includes("여기에_")) {
  setStatus("선생님 설정이 아직 완료되지 않았어요. Supabase 키를 app.js에 입력해 주세요.", true);
}
