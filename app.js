// === Service Worker ===
if('serviceWorker' in navigator){ navigator.serviceWorker.register('service-worker.js'); }

// === IndexedDB ===
let db;
const request=indexedDB.open('scannerRegisterDB',1);
request.onupgradeneeded=e=>{ db=e.target.result; db.createObjectStore('scanners',{keyPath:'barcode'}); db.createObjectStore('assignments',{keyPath:'barcode'}); db.createObjectStore('drivers',{keyPath:'name'}); };
request.onsuccess=e=>db=e.target.result;

// === Tabs ===
document.querySelectorAll('.tab').forEach(tab=>{ tab.addEventListener('click',()=>{ document.querySelectorAll('.tab,.tab-content').forEach(el=>el.classList.remove('active')); tab.classList.add('active'); document.getElementById(tab.dataset.tab).classList.add('active'); }); });

// === Language ===
let currentLang='nl';
const i18nElements=document.querySelectorAll('[data-i18n]');
function loadLanguage(lang){ fetch(`lang/${lang}.json`).then(r=>r.json()).then(dict=>{ i18nElements.forEach(el=>{ const key=el.getAttribute('data-i18n'); if(dict[key]) el.innerText=dict[key]; }); currentLang=lang; document.documentElement.lang=lang; }); }
document.getElementById('language-select').addEventListener('change',e=>loadLanguage(e.target.value));
loadLanguage('nl');

// === Register scanner ===
document.getElementById('save-scanner').addEventListener('click',()=>{ const barcode=document.getElementById('register-scan').value.trim(); if(!barcode) return; const tx=db.transaction('scanners','readwrite'); tx.objectStore('scanners').put({barcode,status:'available'}); document.getElementById('register-scan').value=''; alert('Scanner opgeslagen!'); });

// === Assign scanner ===
document.getElementById('assign-btn').addEventListener('click',()=>{ const barcode=document.getElementById('assign-scan').value.trim(); const driver=document.getElementById('driver-name').value||document.getElementById('driver-select').value; if(!barcode||!driver) return alert('Vul barcode en chauffeur in'); const tx=db.transaction(['assignments','scanners'],'readwrite'); tx.objectStore('assignments').put({barcode,driver,assignedAt:new Date().toISOString(),returnedAt:null}); tx.objectStore('scanners').put({barcode,status:'assigned'}); alert(`Scanner ${barcode} toegewezen aan ${driver}`); });

// === Return scanner ===
document.getElementById('return-btn').addEventListener('click',()=>{ const barcode=document.getElementById('return-scan').value.trim(); if(!barcode) return; const tx=db.transaction(['assignments','scanners'],'readwrite'); const as=tx.objectStore('assignments'); as.get(barcode).onsuccess=e=>{ const record=e.target.result; if(record){ record.returnedAt=new Date().toISOString(); as.put(record); tx.objectStore('scanners').put({barcode,status:'returned'}); alert(`Scanner ${barcode} geretourneerd`); } }; });

// === PDF ===
document.getElementById('generate-report').addEventListener('click',()=>{ const tx=db.transaction('assignments','readonly'); const store=tx.objectStore('assignments'); store.getAll().onsuccess=e=>{ const data=e.target.result; import('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js').then(jsPDF=>{ const {jsPDF:PDF}=jsPDF; const doc=new PDF(); doc.text('Dagrapport',10,10); let y=20; data.forEach(a=>{ const status=a.returnedAt?'✅':'⚠️ NIET GERETOURNEERD'; doc.text(`${a.barcode} - ${a.driver} - ${status}`,10,y); y+=10; }); doc.save('Dagrapport.pdf'); }); }; });

// === Camera scanning ===
let cameraActive=false, codeReader;
document.getElementById('toggle-camera').addEventListener('click',()=>{
  const container=document.getElementById('camera-container');
  const video=document.getElementById('camera-preview');
  if(!cameraActive){ container.classList.remove('hidden'); codeReader=new ZXing.BrowserMultiFormatReader(); codeReader.decodeFromVideoDevice(null,video,result=>{ if(result){ document.getElementById('register-scan').value=result.text; alert(`Gescand: ${result.text}`); codeReader.reset(); } }); cameraActive=true;
  } else { container.classList.add('hidden'); codeReader.reset(); cameraActive=false; }
});