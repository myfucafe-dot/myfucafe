/* AI advertising (Owner). Drafts from the real catalog, manual approval, honest status. Never claims publishing. */
(()=>{
const OWN=['owner'];
VIEWS.push(['ads','AI advertising','rep',['owner','manager']]);GROUP.ads='Admin';
const tm=t=>t?new Date(t).toLocaleString('en-US',{timeZone:'Asia/Manila',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'—';
const tag=(c,t)=>'<span class="tag '+c+'">'+esc(t)+'</span>';
V.ads=async box=>{
 const isO=role()==='owner';
 box.innerHTML='<div class="ph2"><div><h1>AI advertising</h1><p class="sub">Drafts captions from your real menu and prices. Nothing is posted anywhere.</p></div></div><div id="adst"><div class="skel" style="height:140px"></div></div><div id="adset"></div><div id="addr"></div><div id="adact"></div>';
 let st=null;
 const refresh=async()=>{
  try{const r=await sb.functions.invoke('ads-ai',{body:{action:'status'}});if(r.error)throw r.error;st=r.data}catch(e){st=null}
  const cfg=(await call(sb.from('ads_settings').select('*').eq('id',1).maybeSingle()))||{};
  const ds=await call(sb.from('ad_drafts').select('*').order('created_at',{ascending:false}).limit(60));
  const c=(st&&st.counts)||{};
  $('#adst').innerHTML='<div class="card" style="padding:18px 20px"><div class="row" style="gap:10px;flex-wrap:wrap"><h3 style="font-size:24px">AI status</h3>'+(st?(st.active?tag('ok','AI active'):tag('warn','AI not active')):tag('bad','Status unavailable'))+'</div><dl class="sbdl" style="display:grid;grid-template-columns:150px 1fr;gap:6px 14px;margin:10px 0 0">'+
  '<dt>State</dt><dd>'+esc(st?st.state:'Could not reach the AI service')+'</dd>'+
  '<dt>AI key</dt><dd>'+(st?(st.key_present?'Connected ('+esc(st.provider||'AI')+' key present, not tested until the first run)':'Not set. Add GEMINI_API_KEY (free) or ANTHROPIC_API_KEY in Supabase → Edge Functions → Secrets.'):'—')+'</dd>'+
  '<dt>Last success</dt><dd>'+tm(st&&st.last_success)+'</dd>'+
  '<dt>Next run</dt><dd>'+(st?esc(st.scheduler):'—')+'</dd>'+
  '<dt>Drafts / approved</dt><dd>'+(c.draft||0)+' waiting for review · '+(c.approved||0)+' approved · '+(c.rejected||0)+' rejected</dd>'+
  '<dt>On the website</dt><dd>'+(c.published||0)+' published (live until their end date)</dd>'+
  '<dt>Website</dt><dd>'+(st&&st.website?esc(st.website.note):'—')+'</dd>'+
  '<dt>Last error</dt><dd>'+esc((st&&st.last_error)||'none')+'</dd></dl>'+
  (isO?'<p style="margin-top:12px"><button class="btn" id="adgen">Generate drafts now</button></p><div class="err" id="adge"></div>':'')+'</div>';
  $('#adset').innerHTML=isO?'<div class="card" style="padding:18px 20px;margin-top:14px"><h3 style="font-size:24px">Settings</h3>'+
  '<label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" id="ad_en" style="width:auto;min-height:0"'+(cfg.enabled?' checked':'')+'> AI advertising enabled</label>'+
  '<label for="ad_mode">Mode</label><select id="ad_mode"><option value="manual"'+(cfg.mode==='manual'?' selected':'')+'>Manual: I approve, then publish to the website (recommended)</option><option value="auto"'+(cfg.mode==='auto'?' selected':'')+'>Full automation: new ads go live on the website at once (2 days daily, 7 weekly, 14 monthly)</option></select>'+
  '<label for="ad_fr">How often</label><select id="ad_fr">'+['daily','weekly','monthly'].map(x=>'<option value="'+x+'"'+(cfg.frequency===x?' selected':'')+'>'+x+'</option>').join('')+'</select>'+
  '<label for="ad_h">Preferred hours (note only)</label><input id="ad_h" maxlength="60" value="'+esc(cfg.hours||'')+'" placeholder="e.g. 10:00 and 17:00">'+
  '<label for="ad_o">Objective</label><input id="ad_o" maxlength="200" value="'+esc(cfg.objective||'')+'" placeholder="e.g. bring people in on weekday afternoons">'+
  '<label for="ad_s">Caption style</label><input id="ad_s" maxlength="60" value="'+esc(cfg.caption_style||'friendly')+'">'+
  '<label style="display:flex;gap:10px;align-items:center;font-weight:500;margin-top:8px"><input type="checkbox" id="ad_p" style="width:auto;min-height:0"'+(cfg.paused?' checked':'')+'> Paused</label>'+
  '<label style="display:flex;gap:10px;align-items:center;font-weight:500"><input type="checkbox" id="ad_x" style="width:auto;min-height:0"'+(cfg.emergency_stop?' checked':'')+'> Emergency stop (blocks all AI advertising)</label>'+
  '<div class="err" id="ad_e"></div><p><button class="btn" id="ad_sv">Save settings</button></p></div>':'';
  $('#addr').innerHTML='<div class="card" style="padding:18px 20px;margin-top:14px"><h3 style="font-size:24px">Drafts</h3>'+(ds.length?ds.map(d=>'<div class="card line" style="padding:12px;margin-top:10px"><div class="row" style="gap:8px;flex-wrap:wrap"><b>'+esc(d.product_name||'Draft')+'</b>'+tag(d.status==='approved'||d.status==='published'?'ok':d.status==='rejected'?'bad':'warn',d.status)+'<span style="color:var(--mute);font-size:12px">'+tm(d.created_at)+(d.source==='ai'?' · AI':'')+'</span></div><p style="margin:8px 0;white-space:pre-wrap">'+esc(d.caption)+'</p>'+(d.cta?'<p style="margin:0;color:var(--mute)">'+esc(d.cta)+'</p>':'')+(d.status==='approved'?'<p class="sub" style="margin:6px 0 0">Approved. Not yet on the website. Choose days and press Publish.</p>':'')+(d.status==='published'?'<p class="sub" style="margin:6px 0 0">'+(d.ends_on&&d.ends_on<new Date(Date.now()+288e5).toISOString().slice(0,10)?'Expired on ':'Live on the website until ')+esc(d.ends_on||'')+'</p><div class="row" style="margin-top:8px;gap:8px;justify-content:flex-end"><button class="btn sm alt" data-un="'+d.id+'">Take down</button></div>':d.status==='approved'?'<div class="row" style="margin-top:8px;gap:8px;justify-content:flex-end"><button class="btn sm alt" data-ar="'+d.id+':reject">Reject</button><select data-days="'+d.id+'" style="width:auto;min-height:0"><option value="3">3 days</option><option value="7" selected>7 days</option><option value="14">14 days</option></select><button class="btn sm gold" data-pub="'+d.id+'">Publish to website</button></div>':['draft','rejected'].includes(d.status)?'<div class="row" style="margin-top:8px;gap:8px;justify-content:flex-end"><button class="btn sm alt" data-ar="'+d.id+':reject">Reject</button><button class="btn sm" data-ar="'+d.id+':approve">Approve</button></div>':'')+'</div>').join(''):'<p class="empty">No drafts yet.</p>')+'</div>';
  $('#adact').innerHTML=isO&&st&&st.activity&&st.activity.length?'<div class="card" style="padding:18px 20px;margin-top:14px"><h3 style="font-size:24px">AI activity</h3>'+st.activity.map(a=>'<div class="row" style="gap:8px;margin-top:6px"><span style="color:var(--mute);min-width:110px;font-size:12px">'+tm(a.at)+'</span><span>'+(a.ok?'OK':'FAILED')+' · '+esc(a.kind)+' · '+esc(a.detail)+'</span></div>').join('')+'</div>':'';
  const g=$('#adgen');if(g)g.onclick=async()=>{const e=$('#adge');e.textContent='';let msg='';g.disabled=true;g.textContent='Generating…';try{const r=await sb.functions.invoke('ads-ai',{body:{action:'generate'}});let d=r.data;if(r.error){try{d=await r.error.context.json()}catch(x){throw r.error}}
   if(d&&d.status==='ok')toast(d.created+' draft(s) created');else msg=(d&&(d.reason||d.status))||'Failed';}catch(x){msg=x.message||'Failed'}await refresh();const e2=$('#adge');if(e2)e2.textContent=msg};
  const sv=$('#ad_sv');if(sv)sv.onclick=async()=>{const e=$('#ad_e');e.textContent='';try{await call(sb.rpc('save_ads_settings',{p_enabled:$('#ad_en').checked,p_mode:$('#ad_mode').value,p_freq:$('#ad_fr').value,p_hours:$('#ad_h').value.trim(),p_obj:$('#ad_o').value.trim(),p_style:$('#ad_s').value.trim(),p_paused:$('#ad_p').checked,p_stop:$('#ad_x').checked}));toast('Saved');await refresh()}catch(x){e.textContent=x.message}};
  box.querySelectorAll('[data-pub]').forEach(b=>b.onclick=async()=>{const id=b.dataset.pub,sel=box.querySelector('[data-days="'+id+'"]');try{await call(sb.rpc('publish_ad',{p_id:id,p_days:Number(sel.value)}));toast('Live on the website');await refresh()}catch(x){toast(x.message)}});
  box.querySelectorAll('[data-un]').forEach(b=>b.onclick=async()=>{try{await call(sb.rpc('unpublish_ad',{p_id:b.dataset.un}));toast('Taken down');await refresh()}catch(x){toast(x.message)}});
  box.querySelectorAll('[data-ar]').forEach(b=>b.onclick=async()=>{const[id,a]=b.dataset.ar.split(':');try{await call(sb.rpc('review_ad_draft',{p_id:id,p_action:a}));await refresh()}catch(x){toast(x.message)}});
 };
 await refresh();
};
})();
