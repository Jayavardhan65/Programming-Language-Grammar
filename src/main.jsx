import React,{useState} from 'react';
import{createRoot}from'react-dom/client';
import{Sprout,ArrowRight,BookOpen,Code2,FlaskConical,Menu,X,CheckCircle2,XCircle,Play,RotateCcw,ChevronRight,Leaf,Terminal,GraduationCap}from'lucide-react';
import'./styles.css';
const DEFAULT_GRAMMAR=`S -> SL
SL -> ST SL | ST
ST -> id = E ;
E -> E + T | E - T | T
T -> T * F | T / F | F
F -> ( E ) | id | num`;
const examples=[
{name:'Assignment',code:'total = 42;',valid:true,desc:'A variable assigned a number.'},
{name:'Addition',code:'score = 8 + 12;',valid:true,desc:'An arithmetic expression.'},
{name:'Parentheses',code:'answer = (5 + 3) * 2;',valid:true,desc:'Nested expression with precedence.'},
{name:'Multiple statements',code:'a = 5; b = a + 10;',valid:true,desc:'A sequence of assignments.'},
{name:'Missing expression',code:'a = ;',valid:false,desc:'The assignment has no expression.'},
{name:'Missing semicolon',code:'x = 10',valid:false,desc:'Every statement must end with a semicolon.'}
];
function parseGrammar(source){
 const rules={};
 for(const raw of source.split('\n')){const line=raw.trim();if(!line)continue;const m=line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*(?:->|→)\s*(.+)$/);if(!m)throw Error(`Invalid production: "${line}". Use A -> ...`);rules[m[1]]||=[];m[2].split('|').forEach(rhs=>rules[m[1]].push(rhs.trim().split(/\s+/)));}
 if(!rules.S)throw Error('Add a production for the start symbol S.');return rules;
}
function tokenize(input){const out=[];let i=0;while(i<input.length){if(/\s/.test(input[i])){i++;continue;}const rest=input.slice(i);const m=rest.match(/^[A-Za-z_][A-Za-z0-9_]*/)||rest.match(/^\d+(?:\.\d+)?/)||rest.match(/^[=+*/();-]/);if(!m)throw Error(`Unexpected character "${input[i]}" at position ${i+1}.`);const v=m[0];out.push(/^[A-Za-z_]/.test(v)?'id':/^\d/.test(v)?'num':v);i+=v.length;}return out;}
function validate(input,grammarText){
 const rules=parseGrammar(grammarText),tokens=tokenize(input),nts=Object.keys(rules);
 const maxStates=100000,maxDepth=tokens.length*6+24,maxSymbols=tokens.length+10;
 const queue=[{symbols:['S'],trace:['S'],depth:0}],seen=new Set(['S']);
 let head=0,explored=0,answer=null;
 while(head<queue.length&&head<maxStates){
  const current=queue[head++],symbols=current.symbols,idx=symbols.findIndex(s=>nts.includes(s));
  if(idx<0){if(symbols.length===tokens.length&&symbols.every((s,i)=>s===tokens[i])){answer=current.trace;break;}continue;}
  let prefixMatches=true;
  for(let i=0;i<idx;i++){if(i>=tokens.length||symbols[i]!==tokens[i]){prefixMatches=false;break;}}
  if(!prefixMatches||current.depth>=maxDepth||symbols.length>maxSymbols)continue;
  const nt=symbols[idx];
  const productions=[...rules[nt]].sort((a,b)=>Number(a[0]===nt)-Number(b[0]===nt));
  for(const prod of productions){
   explored++;
   const next=[...symbols.slice(0,idx),...prod,...symbols.slice(idx+1)];
   if(next.length>maxSymbols)continue;
   const key=next.join('\\u0001');
   if(seen.has(key))continue;
   seen.add(key);
   queue.push({symbols:next,trace:[...current.trace,`${symbols.join(' ')}  ⇒  ${next.join(' ')}`],depth:current.depth+1});
  }
 }
 return{accepted:!!answer,trace:answer||[],tokens,explored,steps:head};
}
function App(){
 const[page,setPage]=useState('Home'),[mobile,setMobile]=useState(false),[grammar,setGrammar]=useState(DEFAULT_GRAMMAR),[input,setInput]=useState('total = 8 + 12;'),[result,setResult]=useState(null),[error,setError]=useState('');
 const nav=['Home','Learn CFG','Grammar Editor','Simulator','Examples','About'];
 const go=p=>{setPage(p);setMobile(false);window.scrollTo({top:0,behavior:'smooth'});};
 const run=()=>{try{setError('');setResult(validate(input,grammar));}catch(e){setResult(null);setError(e.message);}};
 const load=e=>{setInput(e.code);setPage('Simulator');setResult(null);};
 return <div className="app">
  <div className="announcement"><Leaf size={13}/> A little more structure, a lot more understanding <span>•</span> Interactive CFG learning</div>
  <header className="header wrap">
   <button className="brand" onClick={()=>go('Home')}><span className="brandmark"><Sprout size={21}/></span><span>fieldnotes<small>GRAMMAR LAB</small></span></button>
   <nav>{nav.map(n=><button key={n} className={page===n?'active':''} onClick={()=>go(n)}>{n}</button>)}</nav>
   <button className="nav-cta" onClick={()=>go('Simulator')}>Open simulator <ArrowRight size={15}/></button>
   <button className="mobile-toggle" onClick={()=>setMobile(!mobile)} aria-label="Toggle menu">{mobile?<X/>:<Menu/>}</button>
  </header>
  {mobile&&<div className="mobile-menu">{nav.map(n=><button key={n} onClick={()=>go(n)}>{n}</button>)}</div>}
  {page==='Home'&&<main>
   <section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line"/> THE ART OF LANGUAGE, MADE VISIBLE</div><h1>Give every line<br/>of code <em>a structure.</em></h1><p className="hero-lead">Explore Context-Free Grammars, build the rules behind a tiny programming language, and watch valid expressions take shape.</p><div className="hero-actions"><button className="primary" onClick={()=>go('Simulator')}>Try the simulator <ArrowRight size={17}/></button><button className="text-link" onClick={()=>go('Learn CFG')}>Start with the basics <ChevronRight size={16}/></button></div><div className="hero-note"><span className="avatars"><i>Σ</i><i>→</i><i>{'{}'}</i></span><span>Learn by building, not memorising.</span></div></div>
   <div className="hero-art"><div className="art-label">A GRAMMAR IN THE WILD <span>01 / 03</span></div><div className="paper-card"><div className="paper-top"><span>PRODUCTION RULES</span><span className="live-dot">● LIVE EXAMPLE</span></div><div className="rule"><b>S</b><span>→</span><strong>ST SL</strong></div><div className="rule"><b>ST</b><span>→</span><strong>id = E ;</strong></div><div className="rule"><b>E</b><span>→</span><strong>E + T <i>|</i> T</strong></div><div className="rule"><b>T</b><span>→</span><strong>T * F <i>|</i> F</strong></div><div className="rule"><b>F</b><span>→</span><strong>( E ) <i>|</i> id <i>|</i> num</strong></div><div className="paper-foot"><span>START SYMBOL: S</span><span>CFG / 001</span></div></div><div className="floating-note"><CheckCircle2 size={16}/> <span><b>Accepted</b><small>value = 7 + 5;</small></span></div><div className="art-stamp">THINK<br/>IN RULES</div></div></section>
   <section className="ticker"><div>SYNTAX <b>✳</b> STRUCTURE <b>✳</b> DERIVATION <b>✳</b> LANGUAGE <b>✳</b> SYNTAX <b>✳</b> STRUCTURE <b>✳</b> DERIVATION <b>✳</b></div></section>
   <section className="intro wrap"><div><div className="eyebrow">A SMALL LANGUAGE, A BIG IDEA</div><h2>From simple rules<br/>to working syntax.</h2></div><div className="intro-text"><p>A Context-Free Grammar describes how symbols combine to form meaningful statements. Here, you will design a small grammar for assignments and arithmetic, then test whether a string belongs to its language.</p><button className="text-link" onClick={()=>go('Learn CFG')}>Explore the fundamentals <ArrowRight size={16}/></button></div></section>
   <section className="features wrap"><article className="feature-card"><span className="feature-icon"><BookOpen/></span><small>01 / LEARN</small><h3>Understand the pieces.</h3><p>Meet terminals, non-terminals, production rules and start symbols through clear examples.</p><button onClick={()=>go('Learn CFG')}>Explore lessons <ArrowRight size={15}/></button></article><article className="feature-card featured"><span className="feature-icon"><Code2/></span><small>02 / CREATE</small><h3>Write your own grammar.</h3><p>Change productions, add alternatives and shape the syntax of a tiny language.</p><button onClick={()=>go('Grammar Editor')}>Open the editor <ArrowRight size={15}/></button></article><article className="feature-card"><span className="feature-icon"><FlaskConical/></span><small>03 / TEST</small><h3>See if it belongs.</h3><p>Run strings through the grammar and inspect a leftmost derivation when accepted.</p><button onClick={()=>go('Simulator')}>Run a simulation <ArrowRight size={15}/></button></article></section>
   <section className="bottom-cta wrap"><div><span className="eyebrow">READY WHEN YOU ARE</span><h2>Make the rules.<br/><em>Then see what they say.</em></h2></div><button className="primary light" onClick={()=>go('Simulator')}>Start experimenting <ArrowRight size={17}/></button></section>
  </main>}
  {page==='Learn CFG'&&<main className="subpage wrap"><div className="eyebrow">THE FOUNDATIONS / 01</div><h1 className="page-title">A grammar is a<br/><em>recipe for syntax.</em></h1><p className="page-lead">A Context-Free Grammar (CFG) is a formal system that describes how strings in a language can be generated.</p><div className="lesson-grid"><article className="lesson-main"><h2>The four ingredients</h2><p>Formally, a CFG is a tuple G = (V, Σ, P, S).</p><div className="ingredient"><b>V</b><div><h3>Variables (non-terminals)</h3><p>Symbols that can be expanded using production rules. Example: S, E, T, F.</p></div></div><div className="ingredient"><b>Σ</b><div><h3>Terminals</h3><p>The actual tokens of the language. Example: id, num, +, =, ;, (, ).</p></div></div><div className="ingredient"><b>P</b><div><h3>Productions</h3><p>Rules describing how a variable can be replaced. Example: E → E + T | T.</p></div></div><div className="ingredient"><b>S</b><div><h3>Start symbol</h3><p>The variable from which every derivation begins. We use S.</p></div></div></article><aside className="lesson-aside"><span className="eyebrow">A QUICK EXAMPLE</span><h3>How a rule reads</h3><div className="code-sample">E → E + T | T</div><p>An expression can become an expression plus a term, or simply a term.</p><hr/><b>Remember</b><p>Every production has exactly one non-terminal on its left-hand side. Alternatives on the right are separated by |.</p></aside></div><div className="callout"><GraduationCap/><div><b>Try it yourself</b><p>Use the grammar editor to change a production, then test a sentence in the simulator.</p></div><button className="primary" onClick={()=>go('Grammar Editor')}>Open editor <ArrowRight size={16}/></button></div></main>}
  {page==='Grammar Editor'&&<main className="subpage wrap"><div className="eyebrow">BUILD YOUR LANGUAGE / 02</div><h1 className="page-title">Write the <em>rules.</em></h1><p className="page-lead">Edit the productions below. Use one rule per line, an arrow (Unicode arrow or ASCII arrow), and | to separate alternatives.</p><div className="editor-layout"><section className="editor-panel"><div className="panel-head"><span><Terminal size={16}/> PRODUCTION EDITOR</span><button onClick={()=>setGrammar(DEFAULT_GRAMMAR)}><RotateCcw size={14}/> Reset</button></div><textarea spellCheck="false" value={grammar} onChange={e=>setGrammar(e.target.value)} aria-label="Grammar production rules"/><div className="editor-foot"><span>Start symbol: <b>S</b></span><span>{grammar.split('\n').filter(x=>x.trim()).length} production lines</span></div></section><aside className="editor-help"><h3>Syntax guide</h3><p><code>A → B c</code> means replace A with B followed by terminal c.</p><p><code>A → x | y</code> gives A two possible expansions.</p><p><code>id</code> represents an identifier; <code>num</code> represents a number.</p><button className="primary" onClick={()=>go('Simulator')}>Test this grammar <ArrowRight size={16}/></button></aside></div></main>}
  {page==='Simulator'&&<main className="subpage wrap"><div className="eyebrow">PUT IT TO THE TEST / 03</div><h1 className="page-title">Does it speak<br/><em>your language?</em></h1><p className="page-lead">Enter a statement and see whether your grammar can derive it from the start symbol.</p><div className="sim-layout"><section className="sim-main"><div className="panel-head"><span><Code2 size={16}/> INPUT STRING</span><span className="muted">PROGRAM STATEMENT</span></div><textarea className="input-code" spellCheck="false" value={input} onChange={e=>{setInput(e.target.value);setResult(null);setError('')}}/><div className="sample-row"><span>TRY AN EXAMPLE</span>{examples.slice(0,4).map(e=><button key={e.name} onClick={()=>{setInput(e.code);setResult(null)}}>{e.name}</button>)}</div><div className="run-row"><button className="primary" onClick={run}><Play size={16} fill="currentColor"/> Run grammar test</button><button className="secondary" onClick={()=>{setInput('');setResult(null);setError('')}}>Clear input</button></div>{error&&<div className="result error"><XCircle/><div><b>Grammar error</b><p>{error}</p></div></div>}{result&&<div className={`result ${result.accepted?'success':'error'}`}>{result.accepted?<CheckCircle2/>:<XCircle/>}<div><b>{result.accepted?'String accepted':'String rejected'}</b><p>{result.accepted?'The input can be derived from S using your grammar.':'No derivation was found within the search limits. Check the syntax and production rules.'}</p><small>{result.explored} production alternatives explored · {result.steps} search steps</small></div></div>}{result?.accepted&&<div className="derivation"><div className="panel-head"><span>LEFTMOST DERIVATION</span><span className="muted">{result.trace.length} STEPS</span></div>{result.trace.map((s,i)=><div className="derive-line" key={i}><span>{String(i).padStart(2,'0')}</span><code>{s}</code></div>)}</div>}</section><aside className="sim-sidebar"><div className="sidebar-card"><span className="eyebrow">YOUR GRAMMAR</span><h3>Production rules</h3><pre>{grammar}</pre><button onClick={()=>go('Grammar Editor')}>Edit grammar <ArrowRight size={14}/></button></div><div className="sidebar-card pale"><span className="eyebrow">WHAT COUNTS?</span><p><b>Accepted</b> means a derivation reaches exactly the input tokens. An invalid sequence cannot be generated by the grammar.</p></div></aside></div></main>}
  {page==='Examples'&&<main className="subpage wrap"><div className="eyebrow">LEARN BY EXAMPLE / 04</div><h1 className="page-title">Good syntax.<br/><em>And not-so-good.</em></h1><p className="page-lead">Try these statements in the simulator. The examples use the default grammar included with this lab.</p><div className="examples-grid">{examples.map((e,i)=><article className="example-card" key={e.name}><div className="example-top"><span>EXAMPLE {String(i+1).padStart(2,'0')}</span>{e.valid?<span className="valid-tag">VALID</span>:<span className="invalid-tag">INVALID</span>}</div><h3>{e.name}</h3><code>{e.code}</code><p>{e.desc}</p><button onClick={()=>load(e)}>Test this string <ArrowRight size={15}/></button></article>)}</div></main>}
  {page==='About'&&<main className="subpage wrap"><div className="eyebrow">ABOUT THIS PROJECT / 05</div><h1 className="page-title">A field guide to<br/><em>formal languages.</em></h1><p className="page-lead">Programming Language Grammar is a learning project for exploring the foundations of syntax analysis and compiler design.</p><div className="about-block"><div><span className="eyebrow">THE OBJECTIVE</span><h2>Make abstract rules<br/>feel tangible.</h2></div><p>This interactive lab introduces Context-Free Grammars through a simplified assignment language. Learners can inspect production rules, edit a grammar, test token sequences and review a leftmost derivation for accepted input.</p></div><div className="about-stats"><div><b>01</b><span>Start symbol</span></div><div><b>05</b><span>Non-terminals</span></div><div><b>06</b><span>Example strings</span></div><div><b>∞</b><span>Ways to experiment</span></div></div><div className="callout"><Sprout/><div><b>Keep exploring</b><p>Start with a sample grammar, then make it your own.</p></div><button className="primary" onClick={()=>go('Grammar Editor')}>Build a grammar <ArrowRight size={16}/></button></div></main>}
  <footer className="footer"><div className="wrap footer-inner"><button className="brand footer-brand" onClick={()=>go('Home')}><span className="brandmark"><Sprout size={20}/></span><span>fieldnotes<small>GRAMMAR LAB</small></span></button><p>Made for curious minds and structured thinking.</p><span>CFG / 2026</span></div></footer>
 </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
