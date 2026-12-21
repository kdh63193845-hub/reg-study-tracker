/* Unit study: uses existing V4 data; original starter questions, not copied test-bank items. */
(() => {
  'use strict';
  const bank = [
    [1,'Professional independence','Which action best protects professional independence?',['Accept a contingent fee for an audit','Avoid prohibited financial interests in an audit client','Let management dictate audit conclusions','Ignore conflicts if disclosed'],'B','Independence requires avoiding prohibited financial relationships and conflicts.','독립성은 금지된 재무적 이해관계와 이해상충을 피하는 것이 핵심입니다.','Consider whether an interest can impair objectivity.'],
    [2,'Tax authority','Which source is enacted by Congress?',['Internal Revenue Code','A private tax blog','A taxpayer letter','A preparation worksheet'],'A','The Internal Revenue Code is statutory law enacted by Congress.','법률(IRC)과 해석자료를 구분하세요.','Which source is a statute?'],
    [3,'Business organizations','Which characteristic generally distinguishes a corporation from a sole proprietorship?',['No legal existence separate from its owner','Separate legal personality','No ability to contract','Mandatory single ownership'],'B','A corporation generally has a legal identity separate from its shareholders.','법인과 주주의 별개 법적 인격을 구분하세요.','Think about the identity of the business.'],
    [4,'Consideration','What is consideration in a typical common-law contract?',['A bargain involving an exchange of legal value','A witness signature in every case','A unilateral gift promise alone','A court filing'],'A','Consideration generally requires a bargained-for exchange of legal value.','약인: 법적 가치의 교환이 원칙입니다.','Look for an exchange, not a gift.'],
    [5,'Agency duty','An agent secretly takes a commission from a third party for the principal’s transaction. Which duty is most directly implicated?',['Duty of loyalty','Duty to reimburse the agent','Duty to advertise','Duty to insure'],'A','An undisclosed conflicting benefit implicates the agent’s duty of loyalty.','Fiduciary duty: loyalty와 care를 구분하세요.','Consider the conflict of interest.'],
    [6,'Secured transactions','What generally describes attachment of a security interest?',['It necessarily eliminates every competing claim','It makes the interest enforceable against the debtor when applicable requirements are met','It always requires court approval','It automatically discharges the debt'],'B','Attachment concerns enforceability against the debtor; perfection and priority are separate concepts.','Attachment, perfection, priority는 별개입니다.','Separate enforceability from priority.'],
    [7,'Cost basis','A taxpayer purchases equipment for business use. Which cost generally increases its initial basis?',['A personal vacation','A penalty unrelated to purchase','Delivery and installation necessary to acquire and prepare it for use','An unrelated charitable donation'],'C','Necessary acquisition and preparation costs generally form part of the asset’s cost basis.','취득원가와 당기 비용을 구분하세요.','Identify the cost necessary to acquire the asset.'],
    [8,'Gross income exclusions','Which item is generally excluded from federal gross income?',['Wages','Interest on qualifying municipal bonds','Interest on U.S. Treasury bonds','Rental income'],'B','Qualifying municipal bond interest is generally exempt from federal income tax, unlike U.S. Treasury interest.','Municipal bond와 Treasury bond 이자의 연방 과세 여부를 구분하세요.','Consider which interest may be federally tax-exempt.'],
    [8,'Cash vs. accrual','A cash-method taxpayer receives an unrestricted payment for services. When is it generally included in income?',['When the payment is received','Only when a return is filed','Always in the following year','Only after the customer deducts it'],'A','Under the cash method, income is generally recognized when actually or constructively received.','Cash method: actual or constructive receipt가 핵심입니다.','Focus on receipt rather than earning.'],
    [8,'Social Security benefits','Which item is generally included when calculating provisional income for Social Security benefit taxation?',['Tax-exempt interest','Only wages','Only taxable Social Security benefits','Personal gifts as a universal rule'],'A','The calculation generally includes tax-exempt interest and half of Social Security benefits, along with other relevant income adjustments.','Tax-exempt interest도 provisional income 계산에 들어갑니다.','Tax-exempt does not mean ignored in this calculation.'],
    [9,'Business deductions','Which cost is generally an ordinary and necessary business expense?',['Owner’s personal groceries','Rent for commercial office space used by the business','Personal vacation travel','A personal gift to a family member'],'B','Ordinary and necessary expenses incurred in carrying on a trade or business are generally deductible, subject to applicable limits.','사업 목적 비용과 개인 비용을 구분하세요.','Identify the business purpose.'],
    [10,'Adjustments and deductions','What is the general purpose of an adjustment to gross income?',['Determine adjusted gross income','Determine corporate share price','Convert every credit into a deduction','Determine property title'],'A','Adjustments reduce gross income in computing adjusted gross income when allowed.','Gross income → adjustments → AGI 순서를 기억하세요.','AGI is calculated before the standard or itemized deduction.'],
    [11,'Tax credits','How does a tax credit generally differ from a deduction?',['Both always reduce tax by the same amount','A credit directly reduces tax liability, while a deduction reduces the tax base','Credits increase taxable income','A deduction directly pays the taxpayer'],'B','A credit reduces tax liability; a deduction reduces taxable income or another tax base. Refundability and limitations vary.','Credit은 세액, deduction은 과세소득을 줄입니다.','Which item reduces the tax itself?'],
    [12,'C corporations','Which statement generally describes a C corporation and its shareholders?',['They are always treated as a single taxpayer','The corporation is a separate federal income taxpayer','Dividends always eliminate corporate tax','The corporation never files a return'],'B','A C corporation generally pays tax on its taxable income and shareholders may separately owe tax on dividends.','법인 과세와 주주 과세를 구분하세요.','Consider separate taxpayers.'],
    [13,'Flow-through entities','Which statement generally describes a partnership for federal income tax purposes?',['The partnership’s income is generally allocated to partners','Partners never report allocated income','Only cash distributions can be taxable','The partnership is always a C corporation'],'A','A partnership generally passes items of income, deduction and credit through to its partners.','지분배분액과 현금분배액은 같지 않을 수 있습니다.','Think about pass-through taxation.']
  ].map((q,i)=>({id:'original-'+(i+1),unit:q[0],topic:q[1],stem:q[2],options:q[3],correct:q[4],explanation:q[5],rule:q[6],hint:q[7]}));
  const esc=safe, root=$('unitStudy'), grid=$('unitGrid'), detail=$('unitDetail');
  let unit=null, tab='concept', query='', count='5', mode='unit', queue=[], position=0, active=null, picked='', confidence='normal', reasons=new Set(), usedHint=false, checked=false, saving=false, saved=false, memo='', attemptKey='', status='';
  const letters=['A','B','C','D'];
  const tabList=[['concept','개념 · 손필기'],['practice','MCQ 연습'],['review','오답 · 복습'],['records','문제 기록'],['materials','교재 자료실']];
  const normalizeUnit=v=>{const m=String(v??'').trim().match(/^(?:unit\s*|su\s*)?(\d+)\b/i);return m?Number(m[1]):0};
  const snapshot=()=>window.regUnitWorkspace?.snapshot()||{ready:false,attempts:[],books:[]};
  const notes=()=>window.regCloudAccount?(window.v5Notes||[]):[];
  const attempts=u=>snapshot().attempts.filter(x=>normalizeUnit(x.unit)===u);
  const aiNotes=u=>notes().filter(x=>normalizeUnit(x.unit)===u);
  const mine=u=>bank.filter(x=>x.unit===u);
  const reviewList=u=>attempts(u).filter(x=>x.classification!=='understood');
  const oldReviews=u=>(db.reviews||[]).filter(x=>normalizeUnit(x.unit)===u);
  const oldScores=u=>(db.scores||[]).filter(x=>normalizeUnit(x.unit)===u);
  const filtered=(list,fn)=>list.filter(x=>!query||fn(x).toLowerCase().includes(query.toLowerCase()));
  const goto=id=>document.querySelector('nav [data-tab="'+id+'"]')?.click();
  const button=(action,label,cls='')=>'<button type="button" class="'+cls+'" data-us="'+action+'">'+esc(label)+'</button>';
  function drawGrid(){
    grid.innerHTML=names.map((n,i)=>{const u=i+1,a=attempts(u),o=aiNotes(u),b=mine(u);return '<button type="button" class="us-unit" data-unit="'+u+'"><span class="us-num">UNIT '+u+'</span><strong>'+esc(n)+'</strong><small>'+b.length+' 연습문제 · '+(a.length+o.length+oldReviews(u).length)+' 저장 기록</small><span class="us-arrow">학습실 열기 →</span></button>'}).join('');
  }
  function openUnit(u){if(saving)return;if(active&&checked&&!saved&&snapshot().ready&&!confirm('저장하지 않고 다른 Unit으로 이동할까요?'))return;unit=u;tab='concept';query='';active=null;queue=[];checked=false;draw();detail.scrollIntoView({block:'start',behavior:'smooth'});}
  function noteCard(x){return '<details class="us-item"><summary>'+esc(x.topic||'개념')+'</summary><p class="us-wrap">'+esc(x.question||'')+'</p><p>선택: '+esc(x.selected_answer||'—')+' · 정답: '+esc(x.correct_answer||'—')+'</p><p class="us-wrap">'+esc(x.explanation||'')+'</p><p class="us-rule">'+esc(x.key_rule||'')+'</p><small>복습: '+esc(x.next_review||'완료 / 미정')+'</small></details>'}
  function attemptCard(x){return '<details class="us-item"><summary>'+esc(x.topic)+' · '+esc(x.classification==='understood'?'이해함':x.classification==='guessed'?'낮은 확신도':'복습 필요')+'</summary><p class="us-wrap">'+esc(x.question)+'</p><p>선택 '+esc(x.selected)+' / 정답 '+esc(x.correct)+' · '+esc(x.date)+'</p><p class="us-wrap">'+esc(x.explanation||x.translation||'')+'</p>'+(x.memo?'<p class="us-wrap">메모: '+esc(x.memo)+'</p>':'')+'<button type="button" data-attempt="'+esc(x.id)+'">기존 기록에서 열기</button></details>';}
  function conceptView(){
    const seen=new Set(), rows=[];
    for(const x of mine(unit)){seen.add(x.topic.toLowerCase());rows.push({title:x.topic,rule:x.rule,extra:x.explanation});}
    for(const x of oldReviews(unit)){const t=x.topic||'';if(t&&!seen.has(t.toLowerCase())){seen.add(t.toLowerCase());rows.push({title:t,rule:x.rule||'',extra:x.reason||''});}}
    for(const x of aiNotes(unit)){const t=x.topic||x.key_rule||'';if(t&&!seen.has(t.toLowerCase())){seen.add(t.toLowerCase());rows.push({title:t,rule:x.key_rule||'',extra:x.explanation||''});}}
    for(const x of attempts(unit)){for(const t of x.concepts||[]){if(t&&!seen.has(t.toLowerCase())){seen.add(t.toLowerCase());rows.push({title:t,rule:'저장한 문제와 연결된 개념',extra:x.explanation||x.translation||''});}}}
    return '<p class="us-sub">기존 오답과 문제 기록에서 개념을 모으고 중복 제목을 줄였어요. 아래 자체 작성 요약은 학습용 초안입니다.</p>'+filtered(rows,x=>[x.title,x.rule,x.extra].join(' ')).map(x=>'<details class="us-item"><summary>'+esc(x.title)+'</summary><p>'+esc(x.extra)+'</p><div class="us-rule"><strong>✍ 이것만 손필기 · 참고</strong><p>'+esc(x.rule)+'</p></div></details>').join('')+button('handwriting','기존 손필기 완료 관리 열기');
  }
  function start(){
    const source=mode==='random'?bank:mine(unit);
    if(mode==='weak'){const weak=new Set(reviewList(unit).map(x=>x.practice_id).filter(Boolean));queue=source.filter(x=>weak.has(x.id));}else{
      const played=new Set(snapshot().attempts.map(x=>x.practice_id));
      queue=[...source];for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}queue.sort((a,b)=>Number(played.has(a.id))-Number(played.has(b.id)));
    }
    queue=queue.slice(0,Number(count));position=0;loadQuestion();
  }
  function loadQuestion(){active=queue[position]||null;picked='';confidence='normal';reasons=new Set();usedHint=false;checked=false;saving=false;saved=false;memo='';attemptKey=crypto.randomUUID();status='';drawDetail();}
  function practiceView(){
    if(!active)return '<p class="us-sub">직접 작성한 REG 스타일의 시작 문제은행입니다. Gleim/KAPLI 문제 원문을 복제하지 않았습니다.</p><div class="us-controls"><label>연습 유형<select id="usMode"><option value="unit">현재 Unit · 미풀이 우선</option><option value="random">전체 Unit 랜덤</option><option value="weak">현재 Unit 복습 대상</option></select></label><label>최대 문제 수<select id="usCount">'+[5,10,20,40].map(n=>'<option>'+n+'</option>').join('')+'</select></label>'+button('start','문제 풀이 시작','primary')+'</div><p>'+mine(unit).length+'문제 사용 가능 · 보유 문제 수만큼 출제</p>'+(status?'<p role="status">'+esc(status)+'</p>':'');
    return '<div class="us-prog"><span>Unit '+active.unit+' · '+esc(active.topic)+'</span><span>'+(position+1)+' / '+queue.length+'</span></div><div class="us-bar"><i style="width:'+((position+1)/queue.length*100)+'%"></i></div><h3 class="us-stem">'+esc(active.stem)+'</h3><div class="us-options">'+active.options.map((o,i)=>'<label class="us-option '+(picked===letters[i]?'selected':'')+'"><input type="radio" name="usAnswer" value="'+letters[i]+'" '+(picked===letters[i]?'checked':'')+(checked?' disabled':'')+'><span>'+letters[i]+'. '+esc(o)+'</span></label>').join('')+'</div><label>확신도<select id="usConfidence" '+(checked?'disabled':'')+'><option value="guess">찍음</option><option value="normal">헷갈림</option><option value="sure">확신</option></select></label><label>계산 / 개인 메모<textarea id="usMemo" placeholder="계산 과정, 헷갈리는 점…">'+esc(memo)+'</textarea></label><div class="us-actions">'+(!checked?button('hint','힌트 보기')+button('check','정답 확인','primary'):button('back','연습 종료')+button('next',position+1===queue.length?'완료':'다음 문제','primary'))+'</div>'+(usedHint?'<p class="us-rule">Hint: '+esc(active.hint)+'</p>':'')+(checked?'<div class="us-feedback"><strong>'+ (picked===active.correct?'정답입니다':'오답입니다')+' · 정답 '+active.correct+'</strong><p>'+esc(active.explanation)+'</p><p>'+esc(active.rule)+'</p><label>헷갈린 이유</label><div class="us-reasons">'+['개념 부족','영어 해석','계산 실수','캐나다 세법과 혼동','찍어서 맞힘'].map(r=>'<label><input type="checkbox" data-reason="'+esc(r)+'" '+(reasons.has(r)?'checked':'')+(saved?' disabled':'')+'> '+esc(r)+'</label>').join('')+'</div>'+button('save',saved?'저장 완료':saving?'저장 중…':'풀이 · 복습 기록 저장','primary')+'<p role="status">'+esc(status)+'</p></div>':'');
  }
  function drawDetail(){
    if(!unit)return;
    const a=attempts(unit),o=aiNotes(unit),old=oldReviews(unit),scores=oldScores(unit);
    let html='<div class="us-detailhead"><div><span class="us-num">UNIT '+unit+'</span><h2>'+esc(names[unit-1])+'</h2></div>'+button('all','모든 Unit')+'</div><div class="us-tabs">'+tabList.map(([k,t])=>'<button type="button" data-us-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+t+'</button>').join('')+'</div>';
    if(tab!=='practice'&&tab!=='materials')html+='<input id="usSearch" placeholder="이 Unit에서 검색" value="'+esc(query)+'">';
    if(tab==='concept')html+=conceptView();
    if(tab==='practice')html+=practiceView();
    if(tab==='review')html+='<p class="us-sub">오답·찍음·힌트 사용 및 낮은 확신도 기록입니다. 복습 완료는 기존 복습 관리에서 진행합니다.</p>'+filtered([...reviewList(unit)],x=>x.topic+' '+x.question).map(attemptCard).join('')+filtered(o,x=>x.topic+' '+x.question).map(noteCard).join('')+filtered(old,x=>x.topic+' '+x.rule).map(x=>'<details class="us-item"><summary>'+esc(x.topic)+' · 기존 오답</summary><p>'+esc(x.rule)+'</p><small>'+esc(x.reason)+' · '+esc(x.date)+'</small></details>').join('')+button('reviews','1·3·7일 복습 관리')+button('ai','AI 오답 복습 열기')+button('oldReviews','기존 오답노트 열기');
    if(tab==='records')html+='<p>'+a.length+'개 문제기록 · '+o.length+'개 AI 오답 · '+scores.length+'개 기존 MCQ 세션</p>'+scores.map(x=>'<div class="us-item">'+esc(x.date)+' · '+esc(x.correct)+' / '+esc(x.total)+'문제</div>').join('')+' '+filtered(a,x=>x.topic+' '+x.question).map(attemptCard).join('')+filtered(o,x=>x.topic+' '+x.question).map(noteCard).join('')+button('add','이 Unit 문제 기록 추가','primary');
    if(tab==='materials')html+='<p class="us-sub">로그인한 계정의 비공개 PDF 목록입니다. 기존 문제에 연결된 페이지는 문제 기록에서 바로 열 수 있습니다.</p>'+(snapshot().books.map(b=>'<div class="us-item"><strong>'+esc(b.data.title)+'</strong> · '+esc(b.data.publisher)+' <button type="button" data-book="'+esc(b.record_key)+'">PDF 열기</button></div>').join('')||'<p>등록된 교재 없음 또는 로그인 필요</p>')+button('books','교재 추가 / 관리');
    detail.innerHTML=html;
    const mc=$('usMode'),ct=$('usCount'),cf=$('usConfidence'),check=detail.querySelector('[data-us="check"]'),saveBtn=detail.querySelector('[data-us="save"]');
    if(mc)mc.value=mode;if(ct)ct.value=count;if(cf)cf.value=confidence;if(check)check.disabled=!picked;if(saveBtn)saveBtn.disabled=saved||saving;
  }
  function draw(){drawGrid();grid.hidden=!!unit;detail.hidden=!unit;if(unit)drawDetail();}
  async function saveAttempt(){
    if(saving||saved||!active||!checked)return;
    if(!snapshot().ready){status='기록 저장은 기존 계정에 로그인하고 클라우드 기록이 로드된 후 가능합니다.';drawDetail();return;}
    const q=active, key=attemptKey, isCorrect=picked===q.correct, uncertain=confidence!=='sure'||usedHint||reasons.size>0;
    const classification=isCorrect?(uncertain?'guessed':'understood'):(reasons.has('영어 해석')?'english':'wrong');
    saving=true;status='저장 중…';drawDetail();
    try{
      await window.regUnitWorkspace.savePractice(key,{publisher:'REG Practice',title:'Original Practice',unit:String(q.unit),topic:q.topic,printed:'',page:'',book:'',coverage:'individual',correct:q.correct,selected:picked,classification,image:'',question:q.stem+'\n'+q.options.map((v,i)=>letters[i]+'. '+v).join('\n'),translation:q.rule,A:'',B:'',C:'',D:'',concepts:[q.topic],handwriting:[],words:[],explanation:q.explanation,practice_id:q.id,confidence,usedHint,reasons:[...reasons],memo});
      saved=true;status='계정에 저장되었습니다. '+(classification==='understood'?'이해한 문제로 기록':'1·3·7일 복습 대상');
    }catch(e){status='저장 실패: '+e.message+' · 다시 시도할 수 있습니다.';}finally{saving=false;draw();}
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(saving)return;
    if(b.dataset.unit){openUnit(Number(b.dataset.unit));return;}
    if(b.dataset.usTab){tab=b.dataset.usTab;query='';drawDetail();return;}
    if(b.dataset.attempt){goto('workspace');const item=$('attempt-'+b.dataset.attempt);if(item){item.open=true;item.scrollIntoView({block:'center'});}return;}
    if(b.dataset.book){goto('workspace');[...$('workspaceBooks').querySelectorAll('[data-work-action="book"]')].find(x=>x.dataset.key===b.dataset.book)?.click();return;}
    switch(b.dataset.us){
      case 'all':if(active&&checked&&!saved&&snapshot().ready&&!confirm('저장하지 않고 Unit 목록으로 돌아갈까요?'))return;unit=null;active=null;draw();break;
      case 'start':start();if(!active){status='이 유형에 등록된 연습문제가 아직 없어요.';drawDetail();}break;
      case 'hint':usedHint=true;drawDetail();break;
      case 'check':if(picked){checked=true;drawDetail();}break;
      case 'save':saveAttempt();break;
      case 'next':if(!saved&&snapshot().ready&&!confirm('저장하지 않고 다음 문제로 넘어갈까요?'))return;position++;loadQuestion();if(!active){status='연습이 끝났습니다.';drawDetail();}break;
      case 'back':if(checked&&!saved&&snapshot().ready&&!confirm('저장하지 않고 종료할까요?'))return;active=null;drawDetail();break;
      case 'handwriting':goto('workspace');$('workspaceConcepts').scrollIntoView({block:'center'});break;
      case 'reviews':goto('workspace');$('workspaceReviews').scrollIntoView({block:'center'});break;
      case 'ai':goto('aiNotes');break;
      case 'oldReviews':goto('reviews');break;
      case 'add':goto('workspace');$('attemptForm').elements.unit.value=String(unit);$('attemptForm').scrollIntoView({block:'start'});break;
      case 'books':goto('workspace');$('bookForm').scrollIntoView({block:'start'});break;
    }
  });
  root.addEventListener('change',e=>{
    const t=e.target;
    if(t.name==='usAnswer'){picked=t.value;drawDetail();}
    if(t.id==='usConfidence')confidence=t.value;
    if(t.id==='usMode')mode=t.value;
    if(t.id==='usCount')count=t.value;
    if(t.dataset.reason)t.checked?reasons.add(t.dataset.reason):reasons.delete(t.dataset.reason);
  });
  root.addEventListener('input',e=>{
    if(e.target.id==='usMemo')memo=e.target.value;
    if(e.target.id==='usSearch'){query=e.target.value;const caret=e.target.selectionStart;drawDetail();$('usSearch').focus();$('usSearch').setSelectionRange(caret,caret);}
  });
  document.querySelector('[data-tab="unitStudy"]').addEventListener('click',()=>{$('heading').textContent='Unit별 학습실';$('subheading').textContent='개념 · 문제 · 오답 · 교재를 한곳에서';draw();});
  $('unitStudyLaunch').addEventListener('click',()=>{goto('unitStudy');openUnit(Number($('resumeUnit').value)||8);});
  window.addEventListener('reg-unit-data',()=>{if(root.classList.contains('active')&&!saving&&!(tab==='practice'&&active))draw();});
  draw();
})();
