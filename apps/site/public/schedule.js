/* Work schedules. Managers set shifts per person per day; every staff member sees their own week. */
(()=>{
const MGRS=['owner','admin','manager'];
VIEWS.push(['schedule','Schedule','staff',STAFF]);GROUP.schedule='Team';
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const monday=o=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7)+o*7);return d};
const DAY=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const t12=t=>{if(!t)return'';const[h,m]=t.split(':').map(Number);return(h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
let off=0;
V.schedule=async box=>{
 const boss=MGRS.includes(role()),mon=monday(off),days=[...Array(7)].map((_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);return d});
 const from=ymd(days[0]),to=ymd(days[6]);
 const[rows,dir]=await Promise.all([call(sb.from('work_schedules').select('*').gte('work_date',from).lte('work_date',to)),boss?call(sb.rpc('chat_directory')):Promise.resolve([])]);
 const get=(u,d)=>rows.find(r=>r.user_id===u&&r.work_date===ymd(d));
 $('#pa').innerHTML='<button class="btn sm alt" id="sp">Previous week</button> <button class="btn sm alt" id="st">This week</button> <button class="btn sm alt" id="sn">Next week</button>';
 $('#sp').onclick=()=>{off--;V.schedule(box)};$('#st').onclick=()=>{off=0;V.schedule(box)};$('#sn').onclick=()=>{off++;V.schedule(box)};
 const head='<h3 style="margin:0 0 10px">Week of '+days[0].toLocaleDateString('en-PH',{month:'long',day:'numeric'})+' to '+days[6].toLocaleDateString('en-PH',{month:'long',day:'numeric',year:'numeric'})+'</h3>';
 if(!boss){
  const me=S.user.id;
  box.innerHTML=head+days.map((d,i)=>{const r=get(me,d);return'<div class="card" style="padding:12px 18px;margin-bottom:8px"><div class="row"><b>'+DAY[i]+' '+d.getDate()+'</b><span>'+(r?esc(t12(r.start_time))+' to '+esc(t12(r.end_time)):'<span style="color:var(--mute)">No shift</span>')+'</span></div>'+(r&&r.note?'<div style="color:var(--mute)">'+esc(r.note)+'</div>':'')+'</div>'}).join('')+'<p style="color:var(--mute)">Questions about your schedule? Ask your manager.</p>';
  return}
 const staff=dir.filter(p=>p.is_staff).sort((a,b)=>(a.full_name||'').localeCompare(b.full_name||''));
 if(!staff.length){box.innerHTML=head+'<div class="empty card">No staff accounts yet.</div>';return}
 box.innerHTML=head+'<div style="overflow-x:auto"><table class="tbl" style="min-width:720px"><thead><tr><th>Staff</th>'+days.map((d,i)=>'<th>'+DAY[i]+' '+d.getDate()+'</th>').join('')+'</tr></thead><tbody>'+staff.map(p=>'<tr><td><b>'+esc(p.full_name||'Staff')+'</b><div style="color:var(--mute);font-size:12px">'+esc(hz(p.role))+'</div></td>'+days.map(d=>{const r=get(p.id,d);return'<td><button class="btn sm '+(r?'':'alt')+'" style="width:100%;white-space:nowrap" data-u="'+p.id+'" data-d="'+ymd(d)+'">'+(r?esc(t12(r.start_time).replace(':00',''))+'-'+esc(t12(r.end_time).replace(':00','')):'Add')+'</button></td>'}).join('')+'</tr>').join('')+'</tbody></table></div><p style="color:var(--mute)">Tap a cell to set or change a shift. Past days older than a week cannot be edited.</p>';
 box.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{
  const u=b.dataset.u,d=b.dataset.d,r=rows.find(x=>x.user_id===u&&x.work_date===d),p=staff.find(x=>x.id===u);
  form((p.full_name||'Staff')+' · '+d,[{l:'Working this day?',o:[['1','Working'],['','Day off']],v:r||!rows.length?'1':'1'},{l:'Start',t:'time',v:r?r.start_time.slice(0,5):'08:00'},{l:'End',t:'time',v:r?r.end_time.slice(0,5):'16:00'},{l:'Note (optional)',v:r?r.note||'':''}],'Save',async([w,s,e,n])=>{
   if(w&&(!s||!e))throw new Error('Choose start and end time');
   await call(sb.rpc('set_schedule',{p_user:u,p_date:d,p_start:w?s:null,p_end:w?e:null,p_note:n}));
   document.querySelector('.modal').remove();toast('Schedule saved');V.schedule(box)})});
};
})();
