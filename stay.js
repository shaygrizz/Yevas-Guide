const lodging=[
 ['Tokyo · Ueno','25–29 March','03-25','03-29',4,'Smart Stay SHIZUKU Ueno Ekimae','https://shizuku-hotel.jp/uenoekimae/','A short walk to Ueno Park. Women’s capsule floor, shared bath. Ask about daytime access and bag storage.','Ueno Station Shinobazu Exit Tokyo','Hotel Sardonyx Ueno','https://www.hotel-sardonyx.com/ueno/en/'],
 ['Kyoto · Station','29 March – 3 April','03-29','04-03',5,'Piece Hostel Kyoto','https://piecehotel.com/hotels/piecehostelkyoto','Head to Hachijo East at Kyoto Station. Choose a six-bed women’s dorm or a private room. Ask about early bag drop.','Kyoto station Hachijo East Exit','Hotel Keihan Kyoto Ekiminami','https://kyotoekiminami.hotelkeihan.co.jp/'],
 ['Osaka · Namba','3–6 April','04-03','04-06',3,'First Cabin Midosuji Namba','https://first-cabin.jp/hotels/midosujinanba/','Namba Exit 13, reception on the third floor. Choose the women’s section. Standard cabins share bathrooms. Check-in starts at 17:00. Ask about early bag drop.','Namba station exit 13 Osaka','Toyoko Inn Osaka Namba','https://www.toyoko-inn.com/eng/search/detail/00351/'],
 ['Tokyo · Shinagawa','6–7 April','04-06','04-07',1,'Toyoko Inn Shinagawa-eki Takanawa-guchi','https://www.toyoko-inn.com/eng/search/detail/00029/','Take the Takanawa Exit. A private room for the last night, just a short walk from the Keikyu trains to Haneda.','Shinagawa station Takanawa exit','More rooms by the station',null]
]
const presets=[[220,275,135,70],[260,350,180,80]]
const costKey=i=>'n'+(i?i+3:0),eu=n=>n.toLocaleString('en-GB',{maximumFractionDigits:2})+' €'
const valueAt=i=>Math.max(0,+get('stay'+i,presets[0][i]))
const housing=()=>lodging.reduce((t,h,i)=>t+valueAt(i),0)
const hotelSearch=(q,h)=>'https://www.booking.com/searchresults.html?ss='+encodeURIComponent(q)+'&checkin=2027-'+h[2]+'&checkout=2027-'+h[3]+'&group_adults=1&group_children=0&no_rooms=1&selected_currency=EUR&order=price'
function stayShortcut(i){
 if(i===13)return ''
 const j=i<4?0:i<9?1:i<12?2:3
 return '<button class="staylink" onclick="tab(4);document.getElementById(\'stay'+j+'\').scrollIntoView({block:\'start\'})">Tonight · '+lodging[j][0]+' ›</button>'
}
function stayPrint(){
 return '<h2>Your stays · '+eu(housing())+'</h2>Estimates only. Nothing booked yet.'+lodging.map((h,i)=>'<h3>'+h[1]+' · '+h[5]+' · '+eu(valueAt(i))+'</h3>'+h[7]).join('')
}
function stays(){return '<div class="eyebrow">25 March — 7 April · one guest</div><h2>Where to stay</h2><div class="meter"><small>13 nights · €900 limit</small><div id="money" class="total"></div><progress max="900" aria-label="Accommodation"></progress><div id="balance" aria-live="polite"></div></div><p>All close to the station. Add each stay’s total with taxes to update your budget.</p><div class="presets"><button class="pill" onclick="preset(0)">Target 700 €</button> <button class="pill" onclick="preset(1)">Target 870 €</button></div><p class="muted">Estimates only. Check rates and availability. Picking a plan replaces your amounts.</p>'+lodging.map((h,i)=>'<section id="stay'+i+'" class="hotel"><small>'+h[1]+' · '+h[4]+' '+(['night','nights','nights'][h[4]==1?0:h[4]<5?1:2])+'</small><h2>'+h[0]+'</h2><strong>'+h[5]+'</strong><p>'+h[7]+'</p><label class="cost">Stay total, € <input type="number" inputmode="decimal" min="0" step="0.01" value="'+valueAt(i)+'" oninput="updateStay(this,'+i+')"></label><p class="muted" id="avg'+i+'"></p><div class="links">'+link('Check dates',hotelSearch(h[5],h))+link('Hotel site',h[6])+link('Walk from station','https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(h[8])+'&destination='+encodeURIComponent(h[5]+' Japan')+'&travelmode=walking')+'</div><p>Another option · '+link(h[9],h[10]||hotelSearch(h[8],h))+'</p></section>').join('')+'<div class="note">Check solo check-in at 18, cancellation terms, lockers and bag storage. After Nara, it’s back to Namba.</div><button class="play" onclick="tab(2)">Your budget →</button>'}
function preset(j){presets[j].forEach((v,i)=>set('stay'+i,v));tab(4)}
function updateStay(el,i){if(el.value==='')return;set('stay'+i,Math.max(0,+el.value));refreshStay()}
function refreshStay(){
 const sum=housing(),remaining=Math.round((900-sum)*100)/100
 $('#money').textContent=eu(sum)
 $('progress').value=sum
 $('.meter').classList.toggle('over',remaining<0)
 $('#balance').textContent=(remaining<0?'Over by ':'Left to spend ')+eu(Math.abs(remaining))+' · '+eu(sum/13)+' per night'
 lodging.forEach((h,i)=>$('#avg'+i).textContent=eu(valueAt(i)/h[4])+' per night on average')
}
const seals={1:'✿',6:'♧',9:'☆',11:'♡'}
function stamp(i){if(!seals[i])return '';return '<button class="seal" aria-label="Collect stamp" onclick="collect('+i+')">'+seals[i]+' <span>✿</span></button>'}
function collect(i){
 set('seal'+i,true)
 const n=Object.keys(seals).filter(k=>get('seal'+k,false)).length
 const dlg=$('dialog')
 dlg.innerHTML='<small>Travel stamps · '+n+' / 4</small><h2>'+['','Asakusa','Arashiyama','Osaka','Nara'][[1,6,9,11].indexOf(i)+1]+'</h2><div class="souvenir">'+Object.keys(seals).map(k=>get('seal'+k,false)?seals[k]:'○').join('　')+'</div><p>'+(n===4?'You got all four stamps!<br>Tokyo, Kyoto, Osaka and Nara. Which one would you visit again?':'One stamp per city. Look at the end of each day’s plan!')+'</p><button class="play" onclick="this.closest(\'dialog\').close()">Close</button>'
 dlg.showModal()
}
function motion(){anim=!anim;set('animate',anim);if(!anim){stop();map.stop()}paintMotion()}
function paintMotion(){document.body.classList.toggle('still',!anim);$('#motion').textContent=anim?'❀ Motion on':'❀ Motion off';$('#motion').setAttribute('aria-pressed',anim)}
function initSpring(){
 anim=get('animate',anim);paintMotion()
 document.body.insertAdjacentHTML('beforeend','<dialog></dialog><div class="petals" aria-hidden="true">'+Array.from({length:14},(_,j)=>'<i style="left:'+((j*29)%99)+'%;animation-duration:'+(12+j%7)+'s;animation-delay:-'+j*1.7+'s"></i>').join('')+'</div>')
}
