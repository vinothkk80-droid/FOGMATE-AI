const ids=["speed","road","fog","visibility","temperature","humidity","light","glare","condensation","pedestrian","vehicles","lane","confidence","attention"];
const $=id=>document.getElementById(id);
const get=id=>$(id).value;
let currentRisk={score:0,risk:"LOW"};
let history=[];
let locationMap,fogMap,locationMarker;
let currentCoords=null;
let lastLoggedRisk="";

function calculateRisk(){
 const speed=+get("speed"),road=get("road"),fog=+get("fog"),visibility=+get("visibility"),temperature=+get("temperature"),humidity=+get("humidity"),light=+get("light"),glare=get("glare"),condensation=get("condensation"),pedestrian=get("pedestrian"),vehicles=get("vehicles"),lane=get("lane"),confidence=+get("confidence"),attention=get("attention");
 let score=0;
 if(speed>=80)score+=15;else if(speed>=50)score+=8;
 if(road==="foggy")score+=15;if(road==="wet")score+=12;if(road==="icy")score+=20;
 if(fog>=70)score+=15;else if(fog>=40)score+=8;
 if(visibility<=150)score+=20;else if(visibility<=300)score+=12;else if(visibility<=500)score+=5;
 if(humidity>=85)score+=8;if(temperature<=5)score+=8;if(light<=50)score+=7;
 if(glare==="high")score+=8;else if(glare==="medium")score+=4;
 if(condensation==="high")score+=8;else if(condensation==="moderate")score+=4;
 if(pedestrian==="multiple")score+=8;else if(pedestrian==="one")score+=4;
 if(vehicles==="many")score+=6;else if(vehicles==="few")score+=3;
 if(lane==="poor")score+=8;else if(lane==="partial")score+=4;
 if(attention==="reduced")score+=8;
 // Lower confidence is shown as a data-quality warning, not as proof of higher road risk.
 score=Math.min(score,100);
 const risk=score>=60?"HIGH":score>=30?"MEDIUM":"LOW";
 const color=risk==="HIGH"?"#fb923c":risk==="MEDIUM"?"#facc15":"#4ade80";
 currentRisk={score,risk};
 $("tempValue").textContent=temperature+"°C";$("humidityValue").textContent=humidity+"%";$("visibilityValue").textContent=visibility+" m";
 $("dashboardRisk").textContent=risk;$("dashboardRisk").style.color=color;$("systemStatus").textContent=risk+" RISK";
 $("speedText").textContent=speed+" km/h";$("fogText").textContent=fog+"%";$("visibilityText").textContent=visibility+" m";$("tempText").textContent=temperature+"°C";$("humidityText").textContent=humidity+"%";$("lightText").textContent=light+" lux";$("confidenceText").textContent=confidence+"%";
 $("pedResult").textContent=pedestrian==="none"?"00":pedestrian==="one"?"01":"MULTIPLE";
 $("vehicleResult").textContent=vehicles==="none"?"00":vehicles==="few"?"FEW":"MANY";$("laneResult").textContent=lane.toUpperCase();
 $("riskOutput").textContent=risk;$("riskOutput").style.color=color;$("riskBar").style.width=score+"%";$("riskBar").style.background=color;
 $("riskScore").textContent="Illustrative risk score: "+score+" / 100";
 const alertText=risk==="HIGH"?"High simulated risk conditions detected. Review the selected demo inputs.":risk==="MEDIUM"?"Moderate simulated risk conditions detected. Some demo conditions need attention.":"Lower simulated risk under the selected demo conditions.";
 $("alertBox").textContent=alertText;$("alertBox").style.color=color;$("alertBox").style.background=risk==="HIGH"?"#422c20":risk==="MEDIUM"?"#413b20":"#183b30";
 $("summary").innerHTML=[["Speed",speed+" km/h"],["Road",road.toUpperCase()],["Fog Density",fog+"%"],["Visibility",visibility+" m"],["Temperature",temperature+"°C"],["Humidity",humidity+"%"],["Sensor Confidence Input",confidence+"%"],["Driver Attention Input",attention.toUpperCase()]].map(([a,b])=>`<div class="status-row"><span>${a}</span><strong>${b}</strong></div>`).join("");
 if(risk!==lastLoggedRisk){addHistory(risk,score,road+" · visibility "+visibility+" m");lastLoggedRisk=risk;}
}
function addHistory(risk,score,condition){
 const time=new Date().toLocaleTimeString();
 history.unshift({time,risk,score,condition});history=history.slice(0,30);renderHistory();
}
function renderHistory(){
 $("historyBody").innerHTML=history.length?history.map(x=>`<tr><td>${x.time}</td><td>${x.risk}</td><td>${x.score}/100</td><td>${x.condition}</td></tr>`).join(""):'<tr><td colspan="4">No alerts recorded yet.</td></tr>';
}
ids.forEach(id=>{const el=$(id);el.addEventListener("input",calculateRisk);el.addEventListener("change",calculateRisk);});
$("resetButton").addEventListener("click",()=>{
 const defaults={speed:60,road:"foggy",fog:75,visibility:150,temperature:12,humidity:86,light:35,glare:"high",condensation:"high",pedestrian:"one",vehicles:"few",lane:"partial",confidence:85,attention:"reduced"};
 Object.entries(defaults).forEach(([id,v])=>$(id).value=v);calculateRisk();
});
$("clearHistory").addEventListener("click",()=>{history=[];lastLoggedRisk="";renderHistory();});

function setupMaps(){
 if(!window.L){$("locationMessage").textContent="Map library did not load. Check your internet connection and refresh.";return;}
 const india=[22.5,79];locationMap=L.map("locationMap").setView(india,5);fogMap=L.map("fogMap").setView(india,5);
 const tile="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
 [locationMap,fogMap].forEach(m=>L.tileLayer(tile,{maxZoom:18,attribution:'&copy; OpenStreetMap contributors'}).addTo(m));
 const samples=[[28.6,77.2,"Demo Zone A"],[26.9,75.8,"Demo Zone B"],[30.3,78.0,"Demo Zone C"]];
 samples.forEach(([lat,lon,name])=>L.circleMarker([lat,lon],{radius:9,color:"#fb923c",fillColor:"#fb923c",fillOpacity:.75}).addTo(fogMap).bindPopup(name+" — illustrative sample marker"));
}
function locateUser(){
 const msg=$("locationMessage");
 if(!navigator.geolocation){msg.textContent="This browser does not support geolocation.";return;}
 msg.textContent="Requesting location permission…";
 navigator.geolocation.getCurrentPosition(pos=>{
  const {latitude,longitude,accuracy}=pos.coords;currentCoords={latitude,longitude,accuracy};
  $("locationStatus").textContent="Detected";$("latitudeValue").textContent=latitude.toFixed(5);$("longitudeValue").textContent=longitude.toFixed(5);$("gpsStatus").textContent="AVAILABLE";
  msg.textContent="Location received from your browser. Approximate accuracy: "+Math.round(accuracy)+" m. This demo does not save your location.";
  if(locationMap){if(locationMarker)locationMap.removeLayer(locationMarker);locationMarker=L.marker([latitude,longitude]).addTo(locationMap).bindPopup("Your browser-reported location").openPopup();locationMap.setView([latitude,longitude],13);}
 },err=>{
  const messages={1:"Location permission was denied. Allow location access in your browser settings and try again.",2:"Your location is currently unavailable. Try again in a moment.",3:"Location request timed out. Please try again."};
  msg.textContent=messages[err.code]||"Unable to get location."; $("locationStatus").textContent="Unavailable";
 },{enableHighAccuracy:false,timeout:12000,maximumAge:60000});
}
$("locateButton").addEventListener("click",locateUser);
$("clearLocation").addEventListener("click",()=>{
 currentCoords=null;if(locationMarker&&locationMap)locationMap.removeLayer(locationMarker);locationMarker=null;
 $("locationStatus").textContent="Not detected";$("latitudeValue").textContent="—";$("longitudeValue").textContent="—";$("gpsStatus").textContent="NOT CONNECTED";
 $("locationMessage").textContent="Location display cleared. No location is stored by this demo.";if(locationMap)locationMap.setView([22.5,79],5);
});
$("downloadReport").addEventListener("click",()=>{
 const data={generated:new Date().toLocaleString(),risk:currentRisk.risk,score:currentRisk.score,inputs:Object.fromEntries(ids.map(id=>[id,get()])),gps:currentCoords?`${currentCoords.latitude}, ${currentCoords.longitude}`:"Not available",notice:"Illustrative prototype report. Not a validated road-safety assessment."};
 const lines=["FOGMATE AI — INTERACTIVE PROTOTYPE REPORT","Generated: "+data.generated,"Risk: "+data.risk,"Illustrative score: "+data.score+"/100","","DEMO INPUTS",...Object.entries(data.inputs).map(([k,v])=>`${k}: ${v}`),"","GPS: "+data.gps,"","NOTE: "+data.notice];
 const blob=new Blob([lines.join("\n")],{type:"text/plain"}),url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="FOGMATE_AI_Demo_Report.txt";a.click();URL.revokeObjectURL(url);$("reportMessage").textContent="Your demo report has been prepared.";
});
function setLanguage(lang){
 document.querySelectorAll("[data-en]").forEach(el=>el.textContent=lang==="ta"?el.dataset.ta:el.dataset.en);
 $("englishButton").classList.toggle("selected",lang==="en");$("tamilButton").classList.toggle("selected",lang==="ta");
}
$("englishButton").addEventListener("click",()=>setLanguage("en"));$("tamilButton").addEventListener("click",()=>setLanguage("ta"));
$("menuButton").addEventListener("click",()=>$("mainNav").classList.toggle("open"));
document.querySelectorAll("#mainNav a").forEach(a=>a.addEventListener("click",()=>$("mainNav").classList.remove("open")));
calculateRisk();setupMaps();
