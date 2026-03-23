import { useState, useEffect, useRef } from "react";

// ─── SETUP ────────────────────────────────────────────────────────────────────
const injectAssets = () => {
  if (document.getElementById("tiq-fonts")) return;
  const link = document.createElement("link");
  link.id = "tiq-fonts";
  link.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Figtree:wght@300;400;500;600;700;800&display=swap";
  link.rel = "stylesheet";
  document.head.appendChild(link);
  const style = document.createElement("style");
  style.textContent = `
    *{box-sizing:border-box;margin:0;padding:0}
    body{background:#07090F;overflow:hidden}
    ::-webkit-scrollbar{width:5px}
    ::-webkit-scrollbar-track{background:#0D1120}
    ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.09);border-radius:3px}
    @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    @keyframes spin{to{transform:rotate(360deg)}}
    @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.35}}
    @keyframes glow{0%,100%{box-shadow:0 0 20px rgba(0,200,255,0.2)}50%{box-shadow:0 0 40px rgba(0,200,255,0.4)}}
    .fadeUp{animation:fadeUp 0.4s ease both}
    .spin{animation:spin 0.9s linear infinite}
  `;
  document.head.appendChild(style);
};

// ─── THEME ────────────────────────────────────────────────────────────────────
const T = {
  bg:"#07090F", surface:"#0D1120", surface2:"#131829", surface3:"#1B2337",
  border:"rgba(255,255,255,0.07)", border2:"rgba(255,255,255,0.13)",
  cyan:"#00C8FF", cyanDim:"rgba(0,200,255,0.09)", cyanBorder:"rgba(0,200,255,0.28)",
  gold:"#F0A500", goldDim:"rgba(240,165,0,0.09)", goldBorder:"rgba(240,165,0,0.28)",
  green:"#00E096", greenDim:"rgba(0,224,150,0.09)", greenBorder:"rgba(0,224,150,0.28)",
  red:"#FF4560", redDim:"rgba(255,69,96,0.09)",
  purple:"#A78BFF", purpleDim:"rgba(167,139,255,0.09)",
  text:"#E8EBF4", muted:"#7A849E", faint:"#3D4760", white:"#ffffff",
  serif:"'Instrument Serif',Georgia,serif",
  sans:"'Figtree',system-ui,sans-serif",
};

function hex2rgb(hex){
  const r=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return r?`${parseInt(r[1],16)},${parseInt(r[2],16)},${parseInt(r[3],16)}`:"0,200,255";
}

// ─── API ──────────────────────────────────────────────────────────────────────
const claude = async (system, messages) => {
  const res = await fetch("https://api.anthropic.com/v1/messages",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system,messages})
  });
  const d = await res.json();
  return d.content?.[0]?.text || "";
};

// ─── MOCK CANDIDATES ─────────────────────────────────────────────────────────
const CANDIDATES = [
  {id:1,name:"Alex Rivera",av:"AR",color:T.cyan,
   role:"Frontend Developer",uni:"MIT",gpa:"3.8",
   skills:["React","TypeScript","Node.js","GraphQL","Jest","CSS"],
   projects:["E-commerce platform — 10k active users","Open-source UI library — 800 GitHub stars"],
   exp:"2 startup internships, 1 year freelance web development"},
  {id:2,name:"Priya Sharma",av:"PS",color:T.purple,
   role:"Full Stack Developer",uni:"Stanford",gpa:"3.9",
   skills:["Python","React","Django","PostgreSQL","Docker","AWS"],
   projects:["ML-powered recommendation engine","Real-time collaboration tool"],
   exp:"Google SWE internship, CS research assistant"},
  {id:3,name:"Jordan Kim",av:"JK",color:T.gold,
   role:"Backend Engineer",uni:"Carnegie Mellon",gpa:"3.7",
   skills:["Go","Kubernetes","PostgreSQL","Redis","gRPC","Microservices"],
   projects:["High-throughput payment processing system","Distributed cache library"],
   exp:"Amazon internship, open-source contributor"},
  {id:4,name:"Sam Chen",av:"SC",color:T.green,
   role:"AI/ML Engineer",uni:"UC Berkeley",gpa:"3.95",
   skills:["Python","PyTorch","NLP","RAG","React","FastAPI"],
   projects:["Production sentiment analysis API","CV classification model (95% accuracy)"],
   exp:"OpenAI internship, published ML research paper"},
  {id:5,name:"Taylor Brooks",av:"TB",color:"#FC8181",
   role:"Software Engineer",uni:"Georgia Tech",gpa:"3.6",
   skills:["Java","Spring Boot","React","MySQL","Jenkins","CI/CD"],
   projects:["Banking app with 5k users","Pipeline automation tool"],
   exp:"IBM internship, national hackathon winner"},
];

// ─── SHARED COMPONENTS ───────────────────────────────────────────────────────
const Spin = () => (
  <div className="spin" style={{width:16,height:16,border:`2px solid rgba(255,255,255,0.1)`,borderTopColor:T.cyan,borderRadius:"50%",flexShrink:0}} />
);

const Btn = ({children,onClick,v="primary",disabled,full,sm,style:sx={}}) => {
  const base = {
    fontFamily:T.sans,fontWeight:700,border:"none",cursor:disabled?"not-allowed":"pointer",
    borderRadius:9,transition:"all 0.18s",display:"inline-flex",alignItems:"center",gap:7,
    fontSize:sm?12:14,padding:sm?"7px 14px":"11px 22px",opacity:disabled?0.45:1,
    width:full?"100%":"auto",justifyContent:full?"center":"flex-start",
  };
  const vs = {
    primary:{background:"linear-gradient(135deg,#00C8FF,#0057FF)",color:"#fff",boxShadow:"0 0 20px rgba(0,80,255,0.25)"},
    gold:{background:T.goldDim,color:T.gold,border:`1px solid ${T.goldBorder}`},
    ghost:{background:"transparent",color:T.muted,border:`1px solid ${T.border}`},
    sub:{background:T.surface2,color:T.text,border:`1px solid ${T.border}`},
    green:{background:T.greenDim,color:T.green,border:`1px solid ${T.greenBorder}`},
    red:{background:T.redDim,color:T.red,border:`1px solid ${T.red}33`},
  };
  return <button onClick={disabled?undefined:onClick} style={{...base,...vs[v],...sx}}>{children}</button>;
};

const Inp = ({value,onChange,placeholder,rows,onKeyDown,style:sx={}}) => {
  const base = {
    background:T.surface2,border:`1px solid ${T.border}`,borderRadius:9,
    padding:"10px 14px",color:T.text,fontFamily:T.sans,fontSize:14,
    width:"100%",outline:"none",transition:"border-color 0.2s",resize:"vertical",
    lineHeight:1.6,...sx
  };
  if(rows) return <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} style={{...base,minHeight:rows*26}} rows={rows} />;
  return <input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} onKeyDown={onKeyDown} style={base} />;
};

const Card = ({children,style:sx={},onClick,glow}) => (
  <div onClick={onClick} style={{
    background:T.surface,border:`1px solid ${T.border}`,borderRadius:14,padding:24,
    transition:"border-color 0.2s,transform 0.2s",cursor:onClick?"pointer":"default",
    animation:glow?"glow 3s ease infinite":undefined,...sx
  }}>{children}</div>
);

const Lbl = ({children,color=T.cyan,style:sx={}}) => (
  <div style={{fontFamily:T.sans,fontSize:10,fontWeight:800,letterSpacing:"1.8px",textTransform:"uppercase",color,marginBottom:8,...sx}}>{children}</div>
);

const Chip = ({children,color=T.cyan}) => (
  <span style={{background:`rgba(${hex2rgb(color)},0.1)`,color,border:`1px solid rgba(${hex2rgb(color)},0.22)`,fontSize:11,fontWeight:600,padding:"3px 9px",borderRadius:100,fontFamily:T.sans,whiteSpace:"nowrap"}}>{children}</span>
);

const Avatar = ({av,color,size=40}) => (
  <div style={{width:size,height:size,borderRadius:"50%",background:`rgba(${hex2rgb(color)},0.14)`,border:`1px solid rgba(${hex2rgb(color)},0.3)`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:size*0.35,color,flexShrink:0}}>{av}</div>
);

const ScoreRing = ({score,size=80}) => {
  const col = score>=75?T.green:score>=50?T.gold:T.red;
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{transform:"rotate(-90deg)"}}>
      <circle cx="18" cy="18" r="15.9" fill="none" stroke={T.surface3} strokeWidth="3"/>
      <circle cx="18" cy="18" r="15.9" fill="none" stroke={col} strokeWidth="3"
        strokeDasharray={`${score} ${100-score}`} strokeLinecap="round"/>
    </svg>
  );
};

// ─── SIDEBAR ─────────────────────────────────────────────────────────────────
const Sidebar = ({items,active,setActive,user,role,onLogout}) => (
  <div style={{width:232,flexShrink:0,background:T.surface,borderRight:`1px solid ${T.border}`,display:"flex",flexDirection:"column",height:"100vh"}}>
    <div style={{padding:"22px 18px",borderBottom:`1px solid ${T.border}`}}>
      <div style={{fontFamily:T.serif,fontSize:21,color:T.white,letterSpacing:-0.5}}>
        Talent<span style={{color:T.cyan}}>IQ</span>
      </div>
      <div style={{fontSize:11,color:role==="student"?T.cyan:T.gold,marginTop:3,fontWeight:600,letterSpacing:"1px",textTransform:"uppercase"}}>
        {role==="student"?"Student Portal":"Company Portal"}
      </div>
    </div>
    <div style={{padding:"14px 10px",flex:1,overflow:"auto"}}>
      {items.map(n=>(
        <div key={n.key} onClick={()=>setActive(n.key)} style={{
          padding:"9px 11px",borderRadius:8,cursor:"pointer",marginBottom:3,
          display:"flex",alignItems:"center",gap:9,fontSize:13,fontWeight:active===n.key?600:400,
          color:active===n.key?T.white:T.muted,
          background:active===n.key?(role==="student"?T.cyanDim:T.goldDim):"transparent",
          border:`1px solid ${active===n.key?(role==="student"?T.cyanBorder:T.goldBorder):"transparent"}`,
          transition:"all 0.14s",
        }}>
          <span style={{fontSize:17}}>{n.icon}</span>{n.label}
          {n.badge&&<span style={{marginLeft:"auto",background:T.redDim,color:T.red,fontSize:10,fontWeight:700,padding:"1px 7px",borderRadius:100}}>{n.badge}</span>}
        </div>
      ))}
    </div>
    <div style={{padding:14,borderTop:`1px solid ${T.border}`}}>
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
        <div style={{width:34,height:34,borderRadius:"50%",background:role==="student"?"linear-gradient(135deg,#00C8FF,#0057FF)":"linear-gradient(135deg,#F0A500,#FF6B35)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,fontWeight:700,color:"#fff"}}>
          {user.name[0]?.toUpperCase()}
        </div>
        <div>
          <div style={{fontSize:13,fontWeight:600,color:T.text,lineHeight:1.3}}>{user.name}</div>
          <div style={{fontSize:11,color:T.muted}}>{role==="student"?"Student":"Recruiter"}</div>
        </div>
      </div>
      <Btn onClick={onLogout} v="ghost" full sm>← Sign Out</Btn>
    </div>
  </div>
);

// ─── AUTH SCREEN ─────────────────────────────────────────────────────────────
function AuthScreen({onEnter}) {
  const [role,setRole]=useState(null);
  const [name,setName]=useState("");

  return (
    <div style={{minHeight:"100vh",background:T.bg,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:T.sans,padding:24,position:"relative",overflow:"hidden"}}>
      <div style={{position:"absolute",top:-200,right:-100,width:600,height:600,borderRadius:"50%",background:"rgba(0,80,255,0.12)",filter:"blur(100px)",pointerEvents:"none"}}/>
      <div style={{position:"absolute",bottom:-100,left:-100,width:400,height:400,borderRadius:"50%",background:"rgba(0,200,255,0.07)",filter:"blur(80px)",pointerEvents:"none"}}/>

      <div className="fadeUp" style={{width:"100%",maxWidth:460,zIndex:1}}>
        <div style={{textAlign:"center",marginBottom:44}}>
          <div style={{fontFamily:T.serif,fontSize:40,color:T.white,letterSpacing:-1,lineHeight:1}}>
            Talent<span style={{color:T.cyan}}>IQ</span>
          </div>
          <p style={{color:T.muted,fontSize:14,marginTop:8}}>AI-Powered Talent Pool Platform</p>
          <div style={{display:"inline-flex",alignItems:"center",gap:7,marginTop:14,background:T.cyanDim,border:`1px solid ${T.cyanBorder}`,color:T.cyan,fontSize:11,fontWeight:700,letterSpacing:"1px",textTransform:"uppercase",padding:"5px 14px",borderRadius:100}}>
            <span style={{width:5,height:5,borderRadius:"50%",background:T.cyan,animation:"pulse 2s infinite"}}/>
            Live AI Features Active
          </div>
        </div>

        <Card style={{padding:36}}>
          <h2 style={{fontFamily:T.serif,fontSize:26,color:T.white,marginBottom:6}}>Get started</h2>
          <p style={{color:T.muted,fontSize:14,marginBottom:28}}>Choose your role to enter the platform</p>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:24}}>
            {[
              {key:"student",icon:"🎓",title:"Student",desc:"Build profile, generate CV, find jobs"},
              {key:"company",icon:"🏢",title:"Company",desc:"Post jobs, rank & hire top talent"},
            ].map(r=>(
              <div key={r.key} onClick={()=>setRole(r.key)} style={{
                background:role===r.key?T.cyanDim:T.surface2,
                border:`1px solid ${role===r.key?T.cyanBorder:T.border}`,
                borderRadius:11,padding:"18px 14px",cursor:"pointer",transition:"all 0.18s",textAlign:"center",
              }}>
                <div style={{fontSize:32,marginBottom:8}}>{r.icon}</div>
                <div style={{fontWeight:700,color:T.white,fontSize:15,marginBottom:4}}>{r.title}</div>
                <div style={{fontSize:12,color:T.muted,lineHeight:1.4}}>{r.desc}</div>
              </div>
            ))}
          </div>

          <div style={{marginBottom:20}}>
            <Lbl>{role==="company"?"Company / Recruiter Name":"Your Full Name"}</Lbl>
            <Inp value={name} onChange={setName} placeholder={role==="company"?"Acme Corp / Sarah Johnson":"Alex Rivera"} onKeyDown={e=>e.key==="Enter"&&role&&onEnter(role,name||"User")}/>
          </div>

          <Btn onClick={()=>onEnter(role,name||(role==="student"?"Student":"Recruiter"))} disabled={!role} full>
            Enter Platform →
          </Btn>
        </Card>

        <p style={{textAlign:"center",color:T.faint,fontSize:12,marginTop:18}}>
          CV generation · Skill gap analysis · Mock interviews · Candidate ranking — all powered by Claude AI
        </p>
      </div>
    </div>
  );
}

// ─── STUDENT APP ─────────────────────────────────────────────────────────────
function StudentApp({user,onLogout}) {
  const [view,setView]=useState("profile");
  const [profile,setProfile]=useState({
    name:user.name,title:"",uni:"",gpa:"",bio:"",skills:"",experience:"",projects:""
  });
  const navItems=[
    {key:"profile",icon:"👤",label:"My Profile"},
    {key:"cv",icon:"📄",label:"CV Generator"},
    {key:"gap",icon:"🎯",label:"Skill Gap Analyzer"},
    {key:"interview",icon:"🎤",label:"Mock Interview"},
  ];
  return (
    <div style={{display:"flex",height:"100vh",background:T.bg,fontFamily:T.sans,overflow:"hidden"}}>
      <Sidebar items={navItems} active={view} setActive={setView} user={user} role="student" onLogout={onLogout}/>
      <div style={{flex:1,overflow:"auto",padding:"36px 40px"}}>
        {view==="profile"&&<ProfileView profile={profile} setProfile={setProfile}/>}
        {view==="cv"&&<CVView profile={profile}/>}
        {view==="gap"&&<GapView profile={profile}/>}
        {view==="interview"&&<InterviewView profile={profile}/>}
      </div>
    </div>
  );
}

// ─── PROFILE VIEW ─────────────────────────────────────────────────────────────
function ProfileView({profile,setProfile}) {
  const up=(k,v)=>setProfile(p=>({...p,[k]:v}));
  const fields=["name","title","uni","skills","experience","projects","bio"];
  const pct=Math.round(fields.filter(f=>profile[f]?.trim()).length/fields.length*100);
  const pctColor=pct>=80?T.green:pct>=50?T.gold:T.red;

  return (
    <div className="fadeUp">
      <h2 style={{fontFamily:T.serif,fontSize:34,color:T.white,letterSpacing:-1,marginBottom:6}}>My Profile</h2>
      <p style={{color:T.muted,fontSize:15,marginBottom:32}}>Complete your profile — AI uses all fields to generate your CV, analyze skill gaps, and prep interviews.</p>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:18,marginBottom:18}}>
        <div><Lbl>Full Name</Lbl><Inp value={profile.name} onChange={v=>up("name",v)} placeholder="Jane Smith"/></div>
        <div><Lbl>Professional Title</Lbl><Inp value={profile.title} onChange={v=>up("title",v)} placeholder="Full Stack Developer / CS Student"/></div>
        <div><Lbl>University</Lbl><Inp value={profile.uni} onChange={v=>up("uni",v)} placeholder="MIT, Class of 2025"/></div>
        <div><Lbl>GPA</Lbl><Inp value={profile.gpa} onChange={v=>up("gpa",v)} placeholder="3.8 / 4.0"/></div>
      </div>
      <div style={{marginBottom:18}}><Lbl>Professional Bio</Lbl><Inp value={profile.bio} onChange={v=>up("bio",v)} placeholder="Brief description of who you are and what you're looking for..." rows={3}/></div>
      <div style={{marginBottom:18}}><Lbl>Skills (comma-separated)</Lbl><Inp value={profile.skills} onChange={v=>up("skills",v)} placeholder="React, TypeScript, Python, Node.js, PostgreSQL, Docker, AWS..."/></div>
      <div style={{marginBottom:18}}><Lbl>Work Experience & Internships</Lbl><Inp value={profile.experience} onChange={v=>up("experience",v)} placeholder="Describe your internships, part-time roles, and any professional experience..." rows={4}/></div>
      <div style={{marginBottom:28}}><Lbl>Projects</Lbl><Inp value={profile.projects} onChange={v=>up("projects",v)} placeholder="Describe key projects: what you built, technologies used, and the impact..." rows={4}/></div>

      <Card style={{padding:22}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <span style={{fontSize:13,fontWeight:700,color:T.text}}>Profile Completeness</span>
          <span style={{fontSize:14,fontWeight:800,color:pctColor}}>{pct}%</span>
        </div>
        <div style={{height:6,background:T.surface2,borderRadius:100,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${pct}%`,background:`linear-gradient(90deg,${pctColor}99,${pctColor})`,borderRadius:100,transition:"width 0.5s ease"}}/>
        </div>
        <p style={{fontSize:12,color:pct>=80?T.green:T.muted,marginTop:8}}>
          {pct>=80?"✓ Great profile! Use CV Generator or Skill Gap Analyzer.":"Complete more fields for better AI results."}
        </p>
      </Card>
    </div>
  );
}

// ─── CV VIEW ─────────────────────────────────────────────────────────────────
function CVView({profile}) {
  const [cv,setCv]=useState("");
  const [loading,setLoading]=useState(false);
  const [fmt,setFmt]=useState("professional");
  const [copied,setCopied]=useState(false);

  const generate=async()=>{
    setLoading(true);setCv("");
    const sys=`You are an elite CV writer. Generate a professional, ATS-optimized CV in clean text. Use === SECTION NAME === as section headers. Make it compelling and specific. Sections: Header Info, Professional Summary, Technical Skills, Work Experience, Projects, Education.`;
    const txt=await claude(sys,[{role:"user",content:`Generate a ${fmt} CV for:
Name: ${profile.name||"Candidate"}  |  Title: ${profile.title||"Software Engineer"}
University: ${profile.uni||"University"}  |  GPA: ${profile.gpa||"N/A"}
Bio: ${profile.bio||"Motivated developer"}
Skills: ${profile.skills||"Software development"}
Experience: ${profile.experience||"Academic projects"}
Projects: ${profile.projects||"Various technical projects"}

Make it compelling with action verbs, quantified achievements where possible. ATS-optimized.`}]);
    setCv(txt);setLoading(false);
  };

  const copy=()=>{navigator.clipboard?.writeText(cv);setCopied(true);setTimeout(()=>setCopied(false),2000);};

  return (
    <div className="fadeUp">
      <h2 style={{fontFamily:T.serif,fontSize:34,color:T.white,letterSpacing:-1,marginBottom:6}}>AI CV Generator</h2>
      <p style={{color:T.muted,fontSize:15,marginBottom:28}}>Claude generates a tailored, ATS-optimized CV from your profile data in seconds.</p>

      <Card style={{marginBottom:20,padding:22}}>
        <Lbl>CV Style</Lbl>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:18}}>
          {["professional","technical","creative","academic"].map(f=>(
            <div key={f} onClick={()=>setFmt(f)} style={{
              padding:"7px 16px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:600,
              background:fmt===f?T.cyanDim:T.surface2,border:`1px solid ${fmt===f?T.cyanBorder:T.border}`,
              color:fmt===f?T.cyan:T.muted,transition:"all 0.14s",textTransform:"capitalize",
            }}>{f}</div>
          ))}
        </div>
        <Btn onClick={generate} disabled={loading}>
          {loading?<><Spin/>Generating with AI...</>:"✨ Generate CV"}
        </Btn>
      </Card>

      {cv?(
        <Card className="fadeUp" style={{background:T.surface2}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
            <div><Lbl style={{marginBottom:2}}>Generated CV</Lbl><p style={{fontSize:12,color:T.muted}}>ATS-optimized · {fmt} style</p></div>
            <Btn onClick={copy} v="sub" sm>{copied?"✓ Copied!":"📋 Copy"}</Btn>
          </div>
          <div style={{background:T.surface,border:`1px solid ${T.border}`,borderRadius:10,padding:22,fontSize:13,color:T.text,lineHeight:1.75,fontFamily:T.sans}}>
            {cv.split("\n").map((line,i)=>{
              if(line.match(/^===.+===/)) return <div key={i} style={{fontWeight:800,color:T.cyan,fontSize:12,letterSpacing:"1.5px",textTransform:"uppercase",marginTop:20,marginBottom:8,paddingBottom:6,borderBottom:`1px solid ${T.border}`}}>{line.replace(/===/g,"").trim()}</div>;
              if(line.startsWith("•")||line.startsWith("-")) return <div key={i} style={{paddingLeft:16,color:T.text,marginBottom:2}}>{line}</div>;
              if(!line.trim()) return <div key={i} style={{height:6}}/>;
              return <div key={i} style={{marginBottom:2}}>{line}</div>;
            })}
          </div>
        </Card>
      ):!loading&&(
        <div style={{textAlign:"center",padding:"70px 0",color:T.faint}}>
          <div style={{fontSize:52,marginBottom:14}}>📄</div>
          <p style={{fontSize:14}}>Complete your profile then click Generate</p>
        </div>
      )}
    </div>
  );
}

// ─── GAP VIEW ─────────────────────────────────────────────────────────────────
function GapView({profile}) {
  const [jd,setJd]=useState("");
  const [res,setRes]=useState(null);
  const [loading,setLoading]=useState(false);

  const EG=`Senior Frontend Engineer — TechStartup
Required: React, TypeScript, GraphQL, Next.js, Jest/Cypress testing, CI/CD pipelines, Performance optimization
Nice to have: React Native, Design systems, Web accessibility (WCAG 2.1), Storybook
3+ years professional frontend experience. You'll own our main product dashboard and component library.`;

  const analyze=async()=>{
    setLoading(true);setRes(null);
    const sys=`You are a senior technical recruiter analyzing candidate-job fit. Return ONLY a JSON object (no markdown, no extra text):
{"matchScore":0-100,"matchedSkills":[],"missingRequired":[],"missingOptional":[],"strengths":["3 specific strengths"],"actions":["3 specific actionable recommendations"],"verdict":"2 sentence overall assessment"}`;
    const raw=await claude(sys,[{role:"user",content:`Candidate — ${profile.name||"Candidate"}
Skills: ${profile.skills||"Not specified"}
Experience: ${profile.experience||"Not specified"}
Projects: ${profile.projects||"Not specified"}

Job Description:
${jd}

Return JSON only.`}]);
    try{const clean=raw.replace(/```json|```/g,"").trim();setRes(JSON.parse(clean));}
    catch{setRes({error:raw});}
    setLoading(false);
  };

  const sc=s=>s>=75?T.green:s>=50?T.gold:T.red;

  return (
    <div className="fadeUp">
      <h2 style={{fontFamily:T.serif,fontSize:34,color:T.white,letterSpacing:-1,marginBottom:6}}>Skill Gap Analyzer</h2>
      <p style={{color:T.muted,fontSize:15,marginBottom:28}}>Paste any job description and get an instant AI analysis of your fit, gaps, and action plan.</p>

      <Card style={{marginBottom:20,padding:22}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <Lbl style={{marginBottom:0}}>Job Description</Lbl>
          <button onClick={()=>setJd(EG)} style={{background:"none",border:"none",color:T.cyan,fontSize:12,cursor:"pointer",fontFamily:T.sans,fontWeight:600}}>Use example →</button>
        </div>
        <Inp value={jd} onChange={setJd} placeholder="Paste the full job title, required skills, responsibilities, and qualifications..." rows={6} style={{marginBottom:14}}/>
        <Btn onClick={analyze} disabled={!jd.trim()||loading}>
          {loading?<><Spin/>Analyzing...</>:"🎯 Analyze My Fit"}
        </Btn>
      </Card>

      {res&&!res.error&&(
        <div className="fadeUp" style={{display:"flex",flexDirection:"column",gap:14}}>
          <Card style={{background:T.surface2,padding:26}}>
            <div style={{display:"flex",alignItems:"center",gap:28}}>
              <div style={{position:"relative",flexShrink:0}}>
                <ScoreRing score={res.matchScore} size={90}/>
                <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column"}}>
                  <span style={{fontFamily:T.serif,fontSize:24,color:sc(res.matchScore),lineHeight:1}}>{res.matchScore}</span>
                  <span style={{fontSize:9,color:T.muted,textTransform:"uppercase",letterSpacing:"1px"}}>match</span>
                </div>
              </div>
              <div>
                <Lbl>Overall Assessment</Lbl>
                <p style={{fontSize:14,color:T.text,lineHeight:1.7,maxWidth:500}}>{res.verdict}</p>
              </div>
            </div>
          </Card>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <Card style={{padding:20}}>
              <Lbl color={T.green}>✓ You Have ({res.matchedSkills?.length||0})</Lbl>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {(res.matchedSkills||[]).map(s=><Chip key={s} color={T.green}>{s}</Chip>)}
                {!res.matchedSkills?.length&&<p style={{fontSize:12,color:T.muted}}>None identified from profile</p>}
              </div>
            </Card>
            <Card style={{padding:20}}>
              <Lbl color={T.red}>✗ Missing Required ({res.missingRequired?.length||0})</Lbl>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {(res.missingRequired||[]).map(s=><Chip key={s} color={T.red}>{s}</Chip>)}
                {!res.missingRequired?.length&&<p style={{fontSize:12,color:T.green}}>None — perfect required match!</p>}
              </div>
            </Card>
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
            <Card style={{padding:20}}>
              <Lbl color={T.gold}>⭐ Your Strengths</Lbl>
              {(res.strengths||[]).map((s,i)=>(
                <div key={i} style={{display:"flex",gap:8,marginBottom:9,fontSize:13,color:T.text,lineHeight:1.5}}>
                  <span style={{color:T.gold,flexShrink:0}}>→</span>{s}
                </div>
              ))}
            </Card>
            <Card style={{padding:20}}>
              <Lbl color={T.cyan}>📚 Action Plan</Lbl>
              {(res.actions||[]).map((a,i)=>(
                <div key={i} style={{display:"flex",gap:8,marginBottom:9,fontSize:13,color:T.text,lineHeight:1.5}}>
                  <span style={{color:T.cyan,flexShrink:0,fontWeight:700}}>{i+1}.</span>{a}
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}
      {res?.error&&(
        <Card style={{padding:20}}><Lbl color={T.gold}>Analysis</Lbl><p style={{fontSize:13,color:T.text,whiteSpace:"pre-wrap"}}>{res.error}</p></Card>
      )}
    </div>
  );
}

// ─── INTERVIEW VIEW ───────────────────────────────────────────────────────────
function InterviewView({profile}) {
  const [msgs,setMsgs]=useState([]);
  const [input,setInput]=useState("");
  const [loading,setLoading]=useState(false);
  const [role,setRole]=useState("Frontend Engineer");
  const [started,setStarted]=useState(false);
  const [feedbackMode,setFeedbackMode]=useState(false);
  const bottom=useRef(null);

  useEffect(()=>{bottom.current?.scrollIntoView({behavior:"smooth"});},[msgs,loading]);

  const SYS=`You are a senior technical interviewer at a top tech company conducting a real interview for a ${role} position.
Candidate profile: Name: ${profile.name||"Candidate"}, Skills: ${profile.skills||"software development"}, Experience: ${profile.experience||"student/junior level"}, Projects: ${profile.projects||"academic projects"}.
Conduct a realistic, professional interview. Ask ONE question at a time. After each answer: (1) briefly acknowledge their response in 1 sentence, (2) give specific constructive feedback in 1-2 sentences, (3) ask the next interview question. 
Progress naturally: start easy (intro/background), move to technical, then behavioral, then a coding/system design scenario.
After 6+ exchanges if the user asks for feedback or says they want to end, provide a detailed final assessment with scores (Technical: X/10, Communication: X/10, Problem-Solving: X/10) and specific advice.`;

  const start=async()=>{
    setStarted(true);setLoading(true);setMsgs([]);
    const reply=await claude(SYS,[{role:"user",content:"Please start the interview now."}]);
    setMsgs([{r:"ai",t:reply}]);setLoading(false);
  };

  const send=async()=>{
    if(!input.trim()||loading) return;
    const m={r:"user",t:input};
    const updated=[...msgs,m];
    setMsgs(updated);setInput("");setLoading(true);
    const reply=await claude(SYS,updated.map(x=>({role:x.r==="user"?"user":"assistant",content:x.t})));
    setMsgs([...updated,{r:"ai",t:reply}]);setLoading(false);
  };

  const endAndFeedback=async()=>{
    setFeedbackMode(true);
    const m={r:"user",t:"Please end the interview and give me detailed feedback with scores."};
    const updated=[...msgs,m];
    setMsgs(updated);setLoading(true);
    const reply=await claude(SYS,updated.map(x=>({role:x.r==="user"?"user":"assistant",content:x.t})));
    setMsgs([...updated,{r:"ai",t:reply}]);setLoading(false);
  };

  return (
    <div className="fadeUp" style={{display:"flex",flexDirection:"column",height:"calc(100vh - 72px)"}}>
      <div style={{flexShrink:0,marginBottom:20}}>
        <h2 style={{fontFamily:T.serif,fontSize:34,color:T.white,letterSpacing:-1,marginBottom:6}}>AI Mock Interview</h2>
        <p style={{color:T.muted,fontSize:15}}>Practice with an AI interviewer — get real-time feedback, technical questions, and a final score.</p>
      </div>

      {!started?(
        <Card style={{maxWidth:500}}>
          <Lbl>Target Role</Lbl>
          <Inp value={role} onChange={setRole} placeholder="e.g. Senior Frontend Engineer..." style={{marginBottom:18}}/>
          <p style={{fontSize:13,color:T.muted,marginBottom:20,lineHeight:1.6}}>
            The AI will conduct a realistic structured interview — intro, technical deep-dive, behavioral questions, and a system design scenario — then give you a scored assessment.
          </p>
          <Btn onClick={start}>🎤 Start Interview</Btn>
        </Card>
      ):(
        <>
          <div style={{flex:1,overflow:"auto",display:"flex",flexDirection:"column",gap:14,paddingBottom:8}}>
            {msgs.map((m,i)=>(
              <div key={i} className="fadeUp" style={{display:"flex",gap:10,justifyContent:m.r==="user"?"flex-end":"flex-start"}}>
                {m.r==="ai"&&(
                  <div style={{width:36,height:36,borderRadius:"50%",background:T.cyanDim,border:`1px solid ${T.cyanBorder}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>🎤</div>
                )}
                <div style={{
                  maxWidth:"68%",padding:"13px 17px",fontSize:13,lineHeight:1.75,
                  background:m.r==="user"?`rgba(0,200,255,0.08)`:T.surface2,
                  border:`1px solid ${m.r==="user"?T.cyanBorder:T.border}`,
                  borderRadius:m.r==="user"?"14px 4px 14px 14px":"4px 14px 14px 14px",
                  color:T.text,fontFamily:T.sans,whiteSpace:"pre-wrap",
                }}>{m.t}</div>
                {m.r==="user"&&(
                  <div style={{width:36,height:36,borderRadius:"50%",background:"linear-gradient(135deg,#00C8FF,#0057FF)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:14,color:"#fff",flexShrink:0}}>
                    {profile.name?.[0]?.toUpperCase()||"U"}
                  </div>
                )}
              </div>
            ))}
            {loading&&(
              <div style={{display:"flex",gap:10}}>
                <div style={{width:36,height:36,borderRadius:"50%",background:T.cyanDim,border:`1px solid ${T.cyanBorder}`,display:"flex",alignItems:"center",justifyContent:"center"}}>🎤</div>
                <div style={{padding:"13px 17px",borderRadius:"4px 14px 14px 14px",background:T.surface2,border:`1px solid ${T.border}`,display:"flex",alignItems:"center",gap:10,color:T.muted,fontSize:13}}>
                  <Spin/>Thinking...
                </div>
              </div>
            )}
            <div ref={bottom}/>
          </div>

          <div style={{display:"flex",gap:10,flexShrink:0,paddingTop:12,borderTop:`1px solid ${T.border}`}}>
            <Inp value={input} onChange={setInput} placeholder="Type your answer... (Enter to send)" style={{flex:1}}
              onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&(e.preventDefault(),send())}/>
            <Btn onClick={send} disabled={!input.trim()||loading}>Send</Btn>
            {msgs.length>=4&&!feedbackMode&&<Btn onClick={endAndFeedback} v="gold" disabled={loading} sm>End & Score</Btn>}
            <Btn onClick={()=>{setStarted(false);setMsgs([]);setFeedbackMode(false);}} v="ghost" sm>Reset</Btn>
          </div>
        </>
      )}
    </div>
  );
}

// ─── COMPANY APP ─────────────────────────────────────────────────────────────
function CompanyApp({user,onLogout}) {
  const [view,setView]=useState("post");
  const [job,setJob]=useState({title:"",desc:"",required:"",optional:"",salary:"",level:"Mid-level"});
  const [posted,setPosted]=useState(false);

  const navItems=[
    {key:"post",icon:"📋",label:"Post a Job"},
    {key:"candidates",icon:"👥",label:"Candidate Pool",badge:posted?"5":null},
    {key:"messages",icon:"💬",label:"Messages",badge:"2"},
  ];

  return (
    <div style={{display:"flex",height:"100vh",background:T.bg,fontFamily:T.sans,overflow:"hidden"}}>
      <Sidebar items={navItems} active={view} setActive={setView} user={user} role="company" onLogout={onLogout}/>
      <div style={{flex:1,overflow:"auto",padding:"36px 40px"}}>
        {view==="post"&&<JobView job={job} setJob={setJob} onPost={()=>{setPosted(true);setView("candidates");}}/>}
        {view==="candidates"&&<CandidatesView job={job}/>}
        {view==="messages"&&<MessagesView/>}
      </div>
    </div>
  );
}

// ─── JOB VIEW ────────────────────────────────────────────────────────────────
function JobView({job,setJob,onPost}) {
  const up=(k,v)=>setJob(p=>({...p,[k]:v}));
  const ok=job.title.trim()&&job.desc.trim()&&job.required.trim();

  return (
    <div className="fadeUp">
      <h2 style={{fontFamily:T.serif,fontSize:34,color:T.white,letterSpacing:-1,marginBottom:6}}>Post a Job</h2>
      <p style={{color:T.muted,fontSize:15,marginBottom:32}}>Define the role requirements. AI will use these to rank and score all candidates automatically.</p>

      <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:18,marginBottom:18}}>
        <div><Lbl>Job Title *</Lbl><Inp value={job.title} onChange={v=>up("title",v)} placeholder="Senior Frontend Engineer"/></div>
        <div>
          <Lbl>Seniority</Lbl>
          <select value={job.level} onChange={e=>up("level",e.target.value)} style={{background:T.surface2,border:`1px solid ${T.border}`,borderRadius:9,padding:"10px 14px",color:T.text,fontFamily:T.sans,fontSize:14,width:"100%",outline:"none"}}>
            {["Junior","Mid-level","Senior","Lead","Principal"].map(l=><option key={l}>{l}</option>)}
          </select>
        </div>
      </div>
      <div style={{marginBottom:18}}><Lbl>Job Description *</Lbl><Inp value={job.desc} onChange={v=>up("desc",v)} placeholder="Describe the role, team, responsibilities, and what you're building..." rows={4}/></div>
      <div style={{marginBottom:18}}><Lbl>Required Skills * (comma-separated)</Lbl><Inp value={job.required} onChange={v=>up("required",v)} placeholder="React, TypeScript, Node.js, PostgreSQL, Docker..."/></div>
      <div style={{marginBottom:18}}><Lbl>Nice-to-Have Skills</Lbl><Inp value={job.optional} onChange={v=>up("optional",v)} placeholder="GraphQL, Kubernetes, AWS, ML experience..."/></div>
      <div style={{marginBottom:30}}><Lbl>Salary Range</Lbl><Inp value={job.salary} onChange={v=>up("salary",v)} placeholder="$90,000 – $130,000"/></div>

      <div style={{display:"flex",gap:14,alignItems:"center"}}>
        <Btn onClick={onPost} disabled={!ok} v="gold">🚀 Post Job & View Candidates</Btn>
        {!ok&&<span style={{fontSize:12,color:T.muted}}>Fill in title, description, and required skills to post</span>}
      </div>
    </div>
  );
}

// ─── CANDIDATES VIEW ─────────────────────────────────────────────────────────
function CandidatesView({job}) {
  const [rankings,setRankings]=useState({});
  const [rankLoading,setRankLoading]=useState(false);
  const [sel,setSel]=useState(null);
  const [shortlist,setShortlist]=useState([]);
  const [sorted,setSorted]=useState(CANDIDATES);

  const rankAll=async()=>{
    if(!job.required&&!job.title){alert("Post a job first to rank candidates!");return;}
    setRankLoading(true);
    const sys=`You are a senior technical recruiter. Rank 5 candidates for a role. Return ONLY JSON (no markdown):
{"rankings":[{"id":1,"score":0-100,"summary":"1 sentence specific match reasoning","strengths":["2-3 items"],"gaps":["1-2 items"]},...]}`; 
    const raw=await claude(sys,[{role:"user",content:`Job: ${job.title} (${job.level})
Description: ${job.desc}
Required: ${job.required}
Optional: ${job.optional}

Candidates:
${CANDIDATES.map(c=>`ID${c.id}: ${c.name} — ${c.role}, ${c.uni}, GPA ${c.gpa}. Skills: ${c.skills.join(", ")}. Exp: ${c.exp}. Projects: ${c.projects.join("; ")}`).join("\n")}

Score all 5 candidates 0-100 with reasoning.`}]);
    try{
      const d=JSON.parse(raw.replace(/```json|```/g,"").trim());
      const map={};d.rankings.forEach(r=>{map[r.id]=r;});
      setRankings(map);
      setSorted([...CANDIDATES].sort((a,b)=>(map[b.id]?.score||0)-(map[a.id]?.score||0)));
    }catch(e){console.error(e);}
    setRankLoading(false);
  };

  const sc=s=>s>=80?T.green:s>=60?T.gold:s>=40?"#FC8181":T.red;
  const selC=CANDIDATES.find(c=>c.id===sel);
  const selR=selC&&rankings[selC.id];

  return (
    <div className="fadeUp">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:28,gap:20,flexWrap:"wrap"}}>
        <div>
          <h2 style={{fontFamily:T.serif,fontSize:34,color:T.white,letterSpacing:-1,marginBottom:6}}>Candidate Pool</h2>
          <p style={{color:T.muted,fontSize:14}}>{job.title?`Matching for: ${job.title} (${job.level})·`:"Post a job to enable AI ranking ·"} {CANDIDATES.length} candidates available</p>
        </div>
        <Btn onClick={rankAll} disabled={rankLoading} v="gold">
          {rankLoading?<><Spin/>Ranking all candidates...</>:"⚡ AI Rank All Candidates"}
        </Btn>
      </div>

      <div style={{display:"grid",gridTemplateColumns:sel?"1fr 380px":"1fr",gap:16,alignItems:"start"}}>
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {sorted.map((c,idx)=>{
            const r=rankings[c.id];
            const isShort=shortlist.includes(c.id);
            return (
              <Card key={c.id} onClick={()=>setSel(sel===c.id?null:c.id)} style={{
                padding:18,cursor:"pointer",
                borderColor:sel===c.id?T.cyanBorder:isShort?T.goldBorder:T.border,
                background:sel===c.id?T.cyanDim:T.surface,
              }}>
                <div style={{display:"flex",gap:12,alignItems:"center"}}>
                  {r&&<div style={{fontSize:12,fontWeight:800,color:T.faint,width:18,textAlign:"center",flexShrink:0}}>#{idx+1}</div>}
                  <Avatar av={c.av} color={c.color} size={44}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10}}>
                      <div>
                        <div style={{fontWeight:700,color:T.white,fontSize:15}}>{c.name}
                          {isShort&&<span style={{marginLeft:8,fontSize:10,background:T.goldDim,color:T.gold,border:`1px solid ${T.goldBorder}`,padding:"1px 7px",borderRadius:100,fontWeight:700}}>★ Shortlisted</span>}
                        </div>
                        <div style={{fontSize:12,color:T.muted,marginTop:2}}>{c.role} · {c.uni} · GPA {c.gpa}</div>
                      </div>
                      {r&&(
                        <div style={{textAlign:"right",flexShrink:0}}>
                          <div style={{fontFamily:T.serif,fontSize:30,color:sc(r.score),lineHeight:1}}>{r.score}</div>
                          <div style={{fontSize:9,color:T.muted,textTransform:"uppercase",letterSpacing:"0.8px"}}>match %</div>
                        </div>
                      )}
                    </div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:5,marginTop:8}}>
                      {c.skills.slice(0,5).map(s=><Chip key={s} color={c.color}>{s}</Chip>)}
                      {c.skills.length>5&&<span style={{fontSize:11,color:T.muted,alignSelf:"center"}}>+{c.skills.length-5}</span>}
                    </div>
                    {r&&<p style={{fontSize:12,color:T.muted,marginTop:7,lineHeight:1.5}}>{r.summary}</p>}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {sel&&selC&&(
          <Card className="fadeUp" style={{position:"sticky",top:0,padding:22}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
              <div style={{display:"flex",gap:12,alignItems:"center"}}>
                <Avatar av={selC.av} color={selC.color} size={50}/>
                <div>
                  <div style={{fontWeight:700,color:T.white,fontSize:17}}>{selC.name}</div>
                  <div style={{fontSize:12,color:T.muted,marginTop:2}}>{selC.role} · {selC.uni}</div>
                </div>
              </div>
              <button onClick={()=>setSel(null)} style={{background:"none",border:"none",color:T.muted,fontSize:22,cursor:"pointer",lineHeight:1}}>×</button>
            </div>

            {selR&&(
              <>
                <div style={{marginBottom:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                    <Lbl style={{marginBottom:0}}>AI Match Score</Lbl>
                    <span style={{fontFamily:T.serif,fontSize:22,color:sc(selR.score)}}>{selR.score}%</span>
                  </div>
                  <div style={{height:7,background:T.surface2,borderRadius:100,overflow:"hidden"}}>
                    <div style={{height:"100%",width:`${selR.score}%`,background:`linear-gradient(90deg,${sc(selR.score)}88,${sc(selR.score)})`,borderRadius:100,transition:"width 0.6s ease"}}/>
                  </div>
                  <p style={{fontSize:12,color:T.muted,marginTop:6,lineHeight:1.5}}>{selR.summary}</p>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
                  <div style={{background:T.surface2,borderRadius:9,padding:12}}>
                    <Lbl color={T.green} style={{marginBottom:6}}>Strengths</Lbl>
                    {(selR.strengths||[]).map((s,i)=><div key={i} style={{fontSize:12,color:T.text,marginBottom:4,lineHeight:1.4}}>✓ {s}</div>)}
                  </div>
                  <div style={{background:T.surface2,borderRadius:9,padding:12}}>
                    <Lbl color={T.gold} style={{marginBottom:6}}>Gaps</Lbl>
                    {(selR.gaps||[]).map((g,i)=><div key={i} style={{fontSize:12,color:T.text,marginBottom:4,lineHeight:1.4}}>△ {g}</div>)}
                  </div>
                </div>
              </>
            )}

            <div style={{marginBottom:12}}>
              <Lbl>Skills</Lbl>
              <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                {selC.skills.map(s=><Chip key={s} color={selC.color}>{s}</Chip>)}
              </div>
            </div>
            <div style={{marginBottom:12}}>
              <Lbl>Projects</Lbl>
              {selC.projects.map((p,i)=><div key={i} style={{fontSize:12,color:T.muted,marginBottom:4,lineHeight:1.4}}>• {p}</div>)}
            </div>
            <div style={{marginBottom:18}}>
              <Lbl>Experience</Lbl>
              <p style={{fontSize:12,color:T.text,lineHeight:1.5}}>{selC.exp}</p>
            </div>

            <div style={{display:"flex",gap:8}}>
              <Btn onClick={()=>setShortlist(s=>s.includes(selC.id)?s.filter(x=>x!==selC.id):[...s,selC.id])}
                v={shortlist.includes(selC.id)?"sub":"gold"} sm style={{flex:1,justifyContent:"center"}}>
                {shortlist.includes(selC.id)?"✓ Shortlisted":"⭐ Shortlist"}
              </Btn>
              <Btn v="primary" sm style={{flex:1,justifyContent:"center"}}>✉ Message</Btn>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── MESSAGES VIEW ────────────────────────────────────────────────────────────
function MessagesView() {
  const init=[
    {c:CANDIDATES[1],msgs:[
      {f:"company",t:"Hi Priya! We reviewed your profile and are really impressed with your ML experience. Are you open to a chat about our Senior Full Stack role?"},
      {f:"cand",t:"Hi! Absolutely — I'd love to learn more. What's the team size and what's the main product you're building?"},
      {f:"company",t:"We're a 12-person team building an AI-native analytics platform. Your Django + PostgreSQL background is exactly what we need!"},
    ]},
    {c:CANDIDATES[3],msgs:[
      {f:"company",t:"Sam, your OpenAI internship and published ML paper really stood out. We're building an AI-core product and would love to connect."},
      {f:"cand",t:"Thanks for reaching out! That sounds exciting. Is the role mostly LLM infrastructure or applied ML?"},
    ]},
  ];
  const [threads,setThreads]=useState(init);
  const [active,setActive]=useState(0);
  const [input,setInput]=useState("");
  const bottom=useRef(null);

  useEffect(()=>{bottom.current?.scrollIntoView({behavior:"smooth"});},[active,threads]);

  const send=()=>{
    if(!input.trim()) return;
    setThreads(t=>t.map((th,i)=>i===active?{...th,msgs:[...th.msgs,{f:"company",t:input}]}:th));
    setInput("");
  };

  const th=threads[active];

  return (
    <div className="fadeUp" style={{display:"flex",height:"calc(100vh - 72px)",gap:0}}>
      <div style={{width:240,borderRight:`1px solid ${T.border}`,flexShrink:0,overflow:"auto"}}>
        <h2 style={{fontFamily:T.serif,fontSize:28,color:T.white,letterSpacing:-1,marginBottom:20}}>Messages</h2>
        {threads.map((t,i)=>(
          <div key={i} onClick={()=>setActive(i)} style={{
            display:"flex",gap:10,padding:"10px 12px",cursor:"pointer",borderRadius:9,
            background:active===i?T.goldDim:"transparent",border:`1px solid ${active===i?T.goldBorder:"transparent"}`,
            marginBottom:4,transition:"all 0.14s",
          }}>
            <Avatar av={t.c.av} color={t.c.color} size={38}/>
            <div style={{overflow:"hidden",flex:1}}>
              <div style={{fontWeight:600,fontSize:13,color:T.white}}>{t.c.name}</div>
              <div style={{fontSize:11,color:T.muted,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{t.msgs[t.msgs.length-1]?.t}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{flex:1,display:"flex",flexDirection:"column",paddingLeft:24}}>
        <div style={{paddingBottom:14,borderBottom:`1px solid ${T.border}`,marginBottom:16,flexShrink:0,display:"flex",alignItems:"center",gap:12}}>
          <Avatar av={th.c.av} color={th.c.color} size={38}/>
          <div>
            <div style={{fontWeight:700,color:T.white,fontSize:15}}>{th.c.name}</div>
            <div style={{fontSize:12,color:T.muted}}>{th.c.role} · {th.c.uni}</div>
          </div>
        </div>

        <div style={{flex:1,overflow:"auto",display:"flex",flexDirection:"column",gap:12,paddingBottom:12}}>
          {th.msgs.map((m,i)=>(
            <div key={i} style={{display:"flex",justifyContent:m.f==="company"?"flex-end":"flex-start"}}>
              <div style={{
                maxWidth:"65%",padding:"11px 16px",fontSize:13,lineHeight:1.65,
                background:m.f==="company"?`rgba(240,165,0,0.09)`:T.surface2,
                border:`1px solid ${m.f==="company"?T.goldBorder:T.border}`,
                borderRadius:m.f==="company"?"14px 4px 14px 14px":"4px 14px 14px 14px",
                color:T.text,
              }}>{m.t}</div>
            </div>
          ))}
          <div ref={bottom}/>
        </div>

        <div style={{display:"flex",gap:10,flexShrink:0,paddingTop:12,borderTop:`1px solid ${T.border}`}}>
          <Inp value={input} onChange={setInput} placeholder="Type a message..." style={{flex:1}} onKeyDown={e=>e.key==="Enter"&&(e.preventDefault(),send())}/>
          <Btn onClick={send} v="gold">Send</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── ROOT ─────────────────────────────────────────────────────────────────────
export default function App() {
  useEffect(()=>{injectAssets();},[]);
  const [screen,setScreen]=useState("auth");
  const [user,setUser]=useState(null);

  if(screen==="auth") return <AuthScreen onEnter={(role,name)=>{setUser({role,name});setScreen(role);}}/>;
  if(screen==="student") return <StudentApp user={user} onLogout={()=>setScreen("auth")}/>;
  if(screen==="company") return <CompanyApp user={user} onLogout={()=>setScreen("auth")}/>;
}
