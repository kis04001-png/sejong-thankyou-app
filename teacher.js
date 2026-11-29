const SUPABASE_URL = "https://rjguwirpyivpoxdnhouy.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6k5y6GxVC6zRGQ_c6CVfBA__NMVYAQA";
const BUCKET = "thank-you-letters";
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const statusEl = document.getElementById("teacherStatus");
const lettersEl = document.getElementById("letters");
const loginBox = document.getElementById("loginBox");
const logoutBtn = document.getElementById("logoutBtn");

function status(message, error=false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", error);
}

document.getElementById("loginBtn").addEventListener("click", async () => {
  const email = document.getElementById("teacherEmail").value.trim();
  if (!email) return status("이메일 주소를 입력해 주세요.", true);
  status("로그인 링크를 보내고 있어요...");
  const { error } = await supabaseClient.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.href }
  });
  if (error) return status(error.message, true);
  status("이메일을 확인해 로그인 링크를 눌러 주세요.");
});

logoutBtn.addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  lettersEl.classList.add("hidden");
  loginBox.classList.remove("hidden");
  logoutBtn.classList.add("hidden");
  status("로그아웃했어요.");
});

function makeCard(row, imageUrl) {
  const card = document.createElement("article");
  card.className = "panel";
  card.style.marginBottom = "14px";
  const heading = document.createElement("h2");
  heading.textContent = `${row.student_name} · ${new Date(row.created_at).toLocaleString("ko-KR")}`;
  heading.style.fontSize = "18px";
  const img = document.createElement("img");
  img.src = imageUrl;
  img.alt = `${row.student_name} 학생의 편지 사진`;
  img.style.cssText = "width:100%;max-height:420px;object-fit:contain;border-radius:12px;background:#f7f0e3";
  const replyTitle = document.createElement("h3");
  replyTitle.textContent = "세종대왕님의 답장";
  const reply = document.createElement("p");
  reply.textContent = row.reply;
  reply.style.cssText = "white-space:pre-wrap;line-height:1.9";
  card.append(heading, img, replyTitle, reply);
  return card;
}

async function loadLetters() {
  status("편지를 불러오는 중이에요...");
  const { data, error } = await supabaseClient
    .from("thank_you_letters")
    .select("id, student_name, image_path, reply, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    status("편지를 불러오지 못했어요. 선생님 이메일 허용 정책을 확인해 주세요. " + error.message, true);
    return;
  }
  lettersEl.replaceChildren();
  if (!data.length) {
    status("아직 도착한 편지가 없어요.");
  } else {
    status(`총 ${data.length}개의 편지를 확인했어요.`);
    for (const row of data) {
      const { data: signed, error: imageError } = await supabaseClient.storage
        .from(BUCKET).createSignedUrl(row.image_path, 60 * 30);
      if (!imageError && signed?.signedUrl) lettersEl.append(makeCard(row, signed.signedUrl));
    }
  }
  lettersEl.classList.remove("hidden");
}

async function onAuthChange(session) {
  if (session?.user) {
    loginBox.classList.add("hidden");
    logoutBtn.classList.remove("hidden");
    await loadLetters();
  } else {
    loginBox.classList.remove("hidden");
    logoutBtn.classList.add("hidden");
    lettersEl.classList.add("hidden");
  }
}

supabaseClient.auth.onAuthStateChange((_event, session) => {
  // Auth 콜백 안에서 Supabase 요청을 직접 await 하지 않도록 다음 작업을 분리합니다.
  setTimeout(() => onAuthChange(session), 0);
});
supabaseClient.auth.getSession().then(({ data }) => onAuthChange(data.session));

if (SUPABASE_PUBLISHABLE_KEY.includes("여기에_")) {
  status("선생님 설정이 아직 완료되지 않았어요. teacher.js에 Supabase 키를 입력해 주세요.", true);
}
