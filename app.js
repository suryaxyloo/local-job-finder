import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, where, orderBy, serverTimestamp, doc, updateDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/*
  1) Copy firebase-config.example.js to firebase-config.js and add your Firebase web config.
  2) Set USE_DEMO_MODE to false after configuring Firebase.
  Demo mode stores sample jobs in this browser only; it is not a live multi-user service.
*/
const USE_DEMO_MODE = true;
const firebaseConfig = window.LOCAL_JOB_FIREBASE_CONFIG || null;
let auth = null, db = null, currentUser = null, isAdmin = false;
if (!USE_DEMO_MODE && firebaseConfig) {
  const app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app);
}

const demoJobs = [
 {id:"demo1",title:"Store Assistant",company:"Sri Lakshmi Supermarket",location:"Visakhapatnam",category:"Retail",type:"Full-time",salary:"₹12,000–₹15,000",experience:"Fresher",phone:"9000000001",description:"Assist customers, arrange shelves and support daily store operations. Day shift.",status:"approved"},
 {id:"demo2",title:"Delivery Executive",company:"Local Delivery Partner",location:"Gajuwaka, Visakhapatnam",category:"Delivery",type:"Full-time",salary:"₹14,000–₹20,000",experience:"Any",phone:"9000000002",description:"Deliver customer orders in the nearby area. Valid driving licence required.",status:"approved"},
 {id:"demo3",title:"Office Data Entry",company:"Coastal Services",location:"Visakhapatnam",category:"Office",type:"Part-time",salary:"₹7,000–₹9,000",experience:"Basic computer knowledge",phone:"9000000003",description:"Enter and maintain records. Basic computer skills and attention to detail required.",status:"approved"}
];
let localJobs = JSON.parse(localStorage.getItem("ljf_jobs") || "null") || demoJobs;
let activeCategory = "";
const $ = id => document.getElementById(id);
const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2600)}
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));$(name+"-view").classList.remove("hidden");document.querySelectorAll(".nav-btn").forEach(b=>b.classList.toggle("active",b.dataset.view===name));if(name==="account")refreshAccount()}
document.querySelectorAll(".nav-btn").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
$("year").textContent=new Date().getFullYear();

async function getJobs(){
 if(USE_DEMO_MODE || !db) return localJobs;
 const snap=await getDocs(query(collection(db,"jobs"),where("status","==","approved"),orderBy("createdAt","desc")));
 return snap.docs.map(d=>({id:d.id,...d.data()}));
}
function jobCard(j){
 const phone=String(j.phone||"").replace(/\D/g,"");
 const wa=phone ? `https://wa.me/${phone}?text=${encodeURIComponent("Hello, I saw your "+j.title+" vacancy on Local Job Finder. Is it still available?")}` : "#";
 return `<article class="job-card"><div class="job-top"><div><h3>${escapeHTML(j.title)}</h3><div class="company">${escapeHTML(j.company)}</div></div><span class="tag">${escapeHTML(j.category)}</span></div><div class="job-meta"><span>⌖ ${escapeHTML(j.location)}</span><span>◷ ${escapeHTML(j.type)}</span><span>${escapeHTML(j.experience||"Experience not specified")}</span></div><div class="salary">${escapeHTML(j.salary||"Salary not specified")}</div><p class="job-desc">${escapeHTML(j.description)}</p><div class="job-actions"><small>Contact employer directly</small><a href="${wa}" target="_blank" rel="noopener">WhatsApp employer ↗</a></div></article>`;
}
async function renderJobs(){
 let jobs=[];try{jobs=await getJobs()}catch(e){console.error(e);toast("Could not load jobs. Check Firebase setup.");}
 const term=$("search-input").value.trim().toLowerCase(),loc=$("location-input").value.trim().toLowerCase(),type=$("type-filter").value;
 const filtered=jobs.filter(j=>j.status==="approved" && (!term||[j.title,j.company,j.category,j.description].join(" ").toLowerCase().includes(term)) && (!loc||j.location.toLowerCase().includes(loc)) && (!type||j.type===type) && (!activeCategory||j.category===activeCategory));
 $("jobs-list").innerHTML=filtered.map(jobCard).join("");$("job-count").textContent=`${filtered.length} ${filtered.length===1?"job":"jobs"} found`;$("empty-state").classList.toggle("hidden",filtered.length>0);
}
$("search-button").addEventListener("click",renderJobs);["search-input","location-input","type-filter"].forEach(id=>$(id).addEventListener("input",renderJobs));
document.querySelectorAll(".chip").forEach(b=>b.addEventListener("click",()=>{activeCategory=b.dataset.category;document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("selected",c===b));renderJobs()}));
document.querySelector('.chip[data-category=""]').classList.add("selected");

$("job-form").addEventListener("submit",async e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget).entries());
 const job={...data,phone:data.phone.trim(),status:"pending",createdAt:new Date().toISOString(),ownerId:currentUser?.uid||"demo-employer"};
 if(USE_DEMO_MODE || !db){job.id="local"+Date.now();localJobs.unshift(job);localStorage.setItem("ljf_jobs",JSON.stringify(localJobs));}
 else {if(!currentUser){$("form-message").textContent="Please create an account or sign in before submitting a vacancy.";return;}await addDoc(collection(db,"jobs"),{...job,ownerId:currentUser.uid,createdAt:serverTimestamp()});}
 e.currentTarget.reset();$("form-message").textContent="Thanks! Your vacancy has been submitted for review. It will appear after approval.";
 toast("Vacancy submitted");showView("account");refreshAccount();
});
$("auth-form").addEventListener("submit",async e=>{e.preventDefault();if(USE_DEMO_MODE||!auth){$("auth-message").textContent="Demo mode is active. Configure Firebase to enable real accounts.";return;}const f=new FormData(e.currentTarget);try{await signInWithEmailAndPassword(auth,f.get("email"),f.get("password"));$("auth-message").textContent="Signed in successfully."}catch(err){$("auth-message").textContent=err.message}});
$("signup-button").addEventListener("click",async()=>{if(USE_DEMO_MODE||!auth){$("auth-message").textContent="Demo mode is active. Configure Firebase to create real accounts.";return;}const f=new FormData($("auth-form"));try{await createUserWithEmailAndPassword(auth,f.get("email"),f.get("password"));$("auth-message").textContent="Account created."}catch(err){$("auth-message").textContent=err.message}});
$("logout-button").addEventListener("click",()=>auth?signOut(auth):null);
if(auth) onAuthStateChanged(auth,async user=>{currentUser=user;await refreshAccount()});

async function refreshAccount(){
 $("logout-button").classList.toggle("hidden",!currentUser);$("admin-panel").classList.toggle("hidden",!isAdmin);
 if(USE_DEMO_MODE||!db){$("my-jobs").innerHTML=localJobs.filter(j=>j.ownerId==="demo-employer").map(j=>`<div class="mini-row"><strong>${escapeHTML(j.title)}</strong>${escapeHTML(j.location)} · <span class="status">${escapeHTML(j.status)}</span></div>`).join("")||'<p class="muted">Demo mode: submit a sample vacancy to see it here. Real accounts require Firebase setup.</p>';return;}
 if(!currentUser){$("my-jobs").innerHTML='<p class="muted">Sign in to see your submissions.</p>';return;}
 const snap=await getDocs(query(collection(db,"jobs"),where("ownerId","==",currentUser.uid)));
 $("my-jobs").innerHTML=snap.docs.map(d=>{const j=d.data();return `<div class="mini-row"><strong>${escapeHTML(j.title)}</strong>${escapeHTML(j.location)} · <span class="status">${escapeHTML(j.status)}</span></div>`}).join("")||'<p class="muted">You have not submitted any jobs yet.</p>';
 // Admin role is set manually in Firestore users/{uid}.role = "admin".
 const userSnap=await getDocs(query(collection(db,"users"),where("__name__","==",currentUser.uid)));
 isAdmin=!userSnap.empty && userSnap.docs[0].data().role==="admin";$("admin-panel").classList.toggle("hidden",!isAdmin);
 if(isAdmin) await renderPending();
}
async function renderPending(){
 const snap=await getDocs(query(collection(db,"jobs"),where("status","==","pending")));
 $("pending-jobs").innerHTML=snap.docs.map(d=>{const j=d.data();return `<div class="mini-row"><strong>${escapeHTML(j.title)} — ${escapeHTML(j.company)}</strong>${escapeHTML(j.location)} · ${escapeHTML(j.phone)}<p>${escapeHTML(j.description)}</p><button class="primary" data-approve="${d.id}">Approve</button><button class="secondary" data-reject="${d.id}">Reject</button></div>`}).join("")||'<p class="muted">No pending vacancies.</p>';
 $("pending-jobs").querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",()=>moderate(b.dataset.approve,"approved")));
 $("pending-jobs").querySelectorAll("[data-reject]").forEach(b=>b.addEventListener("click",()=>moderate(b.dataset.reject,"rejected")));
}
async function moderate(id,status){await updateDoc(doc(db,"jobs",id),{status});toast("Vacancy "+status);await renderPending();await renderJobs()}
renderJobs();
if("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(()=>{});