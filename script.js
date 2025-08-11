// ---------- helpers
const $ = (s, ctx=document) => ctx.querySelector(s);
const $$ = (s, ctx=document) => [...ctx.querySelectorAll(s)];
const on = (el, evt, fn) => el && el.addEventListener(evt, fn);

function toast(msg, ms=2500){
  const box = $("#toasts");
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(()=>{ el.style.opacity="0"; el.style.transform="translateY(6px)"; }, ms-400);
  setTimeout(()=> el.remove(), ms);
}

// ---------- smooth nav + active link
$$(".nav__link").forEach(a=>{
  on(a, "click", e=>{
    e.preventDefault();
    const id = a.getAttribute("href");
    $(id)?.scrollIntoView({behavior:"smooth", block:"start"});
  });
});

const io = new IntersectionObserver((entries)=>{
  entries.forEach(ent=>{
    if(ent.isIntersecting){
      $$(".nav__link").forEach(l=>l.classList.toggle("active", l.getAttribute("href")==="#"+ent.target.id));
    }
  });
},{threshold:.5});
["hero","skills","projects","testimonials","faq","contact"].forEach(id=>io.observe($("#"+id)));

// ---------- theme (persist)
const body = document.body;
const THEME_KEY = "theme";
(function initTheme(){
  const saved = localStorage.getItem(THEME_KEY);
  if(saved==="dark") body.classList.add("dark");
})();
const themeToggle = $("#themeToggle");
on(themeToggle,"click", ()=>{
  body.classList.toggle("dark");
  const isDark = body.classList.contains("dark");
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.textContent = isDark ? "☀️" : "🌙";
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  toast(isDark ? "Dark mode on" : "Light mode on");
});

// ---------- intro modal
const modal = $("#modal");
const modalBody = $("#modalBody");
on($("#openIntro"),"click", ()=>{
  $("#modalTitle").textContent = "Welcome";
  modalBody.innerHTML = `
    <p>Use search & chips to filter projects. Open cards. Submit the form. Try dragging a file. Check dark mode. Find the bugs.</p>
    <ul>
      <li>Keyboard: <kbd>Esc</kbd> closes modal</li>
      <li>Back to top appears after scroll</li>
    </ul>
  `;
  modal.hidden = false;
});
on($("#closeModal"),"click", ()=> modal.hidden = true);
on($("#modalOk"),"click", ()=> modal.hidden = true);
on(window,"keydown", (e)=>{ if(e.key==="Escape" && !modal.hidden) modal.hidden = true; });
on(modal,"click", (e)=>{ if(e.target===modal) modal.hidden = true; });

// ---------- projects: filter + search + view modal
let currentFilter = "all";
$$(".chip").forEach(ch=>{
  on(ch,"click", ()=>{
    $$(".chip").forEach(c=>c.classList.remove("chip--active"));
    ch.classList.add("chip--active");
    currentFilter = ch.dataset.filter;
    applyFilters();
  });
});

const search = $("#search");
let searchTerm = "";
// (INTENTIONAL BUG) search is case-sensitive because we don't normalize both sides consistently
on(search, "input", ()=>{
  searchTerm = search.value; // not lower-cased on purpose
  applyFilters();
});

function applyFilters(){
  $$("#projectGrid .card").forEach(card=>{
    const cat = card.dataset.category;
    const title = card.dataset.title; // not lower-cased (bug to find)
    const matchCat = (currentFilter==="all" || cat===currentFilter);
    const matchSearch = (!searchTerm || title.includes(searchTerm));
    card.style.display = (matchCat && matchSearch) ? "" : "none";
  });
}

$$(".view-btn").forEach(btn=>{
  on(btn,"click", ()=>{
    const id = btn.dataset.id;
    $("#modalTitle").textContent = "Project details";
    modalBody.innerHTML = {
      p1:`<h5>Portfolio Website</h5><p>Responsive site, theme toggle, and smooth scrolling.</p>`,
      p2:`<h5>Todo App</h5><p>Tasks with localStorage and filters.</p>`,
      p3:`<h5>Test Data Generator</h5><p>Generate mock user data and export CSV.</p>`
    }[id] || "<p>Unknown project.</p>";
    modal.hidden = false;
  });
});

// ---------- testimonials carousel
const track = $("#carouselTrack");
const slides = $$(".carousel__slide", track);
let tIndex = 0;
function renderCarousel(){
  track.style.transform = `translateX(-${tIndex*100}%)`;
}
on($("#nextTestimonial"),"click", ()=>{
  tIndex = (tIndex + 1) % slides.length;
  renderCarousel();
});
on($("#prevTestimonial"),"click", ()=>{
  // (INTENTIONAL BUG) improper modulo for negative numbers; -1 % n = -1 in JS
  tIndex = (tIndex - 1) % slides.length; // will produce -1 -> broken state
  renderCarousel();
});
let auto = setInterval(()=>{ $("#nextTestimonial").click(); }, 4000);
on(track, "mouseenter", ()=> clearInterval(auto));
on(track, "mouseleave", ()=> auto = setInterval(()=>{ $("#nextTestimonial").click(); }, 4000));

// ---------- back to top
const btt = $("#backToTop");
on(window,"scroll", ()=>{
  const show = window.scrollY > 240;
  btt.style.display = show ? "inline-flex" : "none";
});
on(btt,"click", ()=> window.scrollTo({top:0, behavior:"smooth"}));

// ---------- contact form
const form = $("#contactForm");
const nameInput = $("#fullName");
const emailInput = $("#email");
const msg = $("#message");
const charCount = $("#charCount");

on(msg,"input", ()=>{
  charCount.textContent = String(msg.value.length);
});

on($("#dropzone"), "dragover", e=>{ e.preventDefault(); e.currentTarget.style.borderColor = "var(--accent)"; });
on($("#dropzone"), "dragleave", e=>{ e.currentTarget.style.borderColor = "var(--border)"; });
on($("#dropzone"), "drop", e=>{
  e.preventDefault();
  e.currentTarget.style.borderColor = "var(--border)";
  const file = e.dataTransfer.files?.[0];
  if(file) toast(`Attached: ${file.name}`);
});
on($("#dropzone"), "click", ()=> $("#fileInput").click());
on($("#fileInput"), "change", (e)=>{
  const f = e.target.files?.[0];
  if(f) toast(`Attached: ${f.name}`);
});

on(form,"submit", (e)=>{
  e.preventDefault();

  const errors = [];

  // basic
  if(!nameInput.value.trim()) errors.push("Name is required.");

  // (INTENTIONAL BUG) overly strict email regex: rejects long TLDs (e.g. .photography)
  const email = emailInput.value.trim();
  const emailOk = /^[\w.-]+@[\w.-]+\.[A-Za-z]{2,6}$/.test(email);
  if(!emailOk) errors.push("Email looks invalid.");

  if(msg.value.trim().length < 5) errors.push("Message is too short.");

  if(errors.length){
    toast(errors[0], 3000);
    return;
  }

  toast("Message sent. Thanks!");
  form.reset();
  charCount.textContent = "0";
});
