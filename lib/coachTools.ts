export type Entry={kind:string,id:string,day:string,version:number,fields:Record<string,string>};
export const careerKinds=["resume","practice","interview"];
export const lifeKinds=["daily","plan","reflection"];
const limits:Record<string,Record<string,number>>={
 resume:{title:100,text:18000},
 practice:{role:100,question:500,answer:4000},
 interview:{role:100,date:10,next:500},
 daily:{win:400,next:400},
 reflection:{win:400,next:400},
 plan:{title:150,first:250,second:250,third:250,done:3}
};
export function validFields(kind:string,fields:unknown){
 if(!Object.hasOwn(limits,kind)||!fields||typeof fields!=="object"||Array.isArray(fields))return false;
 const spec=limits[kind],data=fields as Record<string,string>;
 if(Object.keys(data).length!==Object.keys(spec).length||!Object.entries(spec).every(([key,n])=>
  typeof data[key]==="string"&&data[key].trim()&&data[key].length<=n&&!data[key].includes("\0")))return false;
 if(kind==="plan")return /^[01]{3}$/.test(data.done);
 if(kind==="interview")return /^\d{4}-\d\d-\d\d$/.test(data.date)&&Number.isFinite(Date.parse(data.date))&&new Date(data.date).toISOString().slice(0,10)===data.date&&Number(data.date.slice(0,4))>=1900;
 return true;
}
export const prompts=[
 "What drew you to this role, and which experience best prepares you for it?",
 "Describe a conflict with a teammate. What did you personally do, and what changed?",
 "Tell me about a project you led under a tight deadline. How did you measure success?",
 "Describe a setback. What did you learn and apply the next time?",
 "Which change would you prioritize in your first 90 days, and how would you evaluate it?"
];
export function review(answer:string){
 const tests:[string,RegExp][]=[
  ["Set the scene with a specific challenge or example.",/\b(when|while|example|during|challenge|project|situation|at my|last year|once)\b/i],
  ["Name the goal or your responsibility.",/\b(goal|needed|task|responsible|objective|aim|target|had to|priority)\b/i],
  ["Explain the action you personally took.",/\bi (?:\w+ )?(led|built|created|organized|implemented|changed|met|designed|asked|worked|decided|developed|introduced|started|managed|helped|proposed|coached|resolved|revised|made|set|launched|taught)\b/i],
  ["Describe an outcome or lesson learned.",/\b(result|outcome|learned|improved|increased|decreased|reduced|saved|achieved|grew|won|earned|finished|completed|exceeded)\b/i]
 ];
 const tips=tests.filter(([,re])=>!re.test(answer)).map(([tip])=>tip);
 return {score:100-tips.length*25,tips};
}
const stop=new Set("with this that from will have your must should ability minimum required requirements experience preferred including skills position about work years year team role other such duties responsibilities working strong knowledge their into within able using looking candidate company employer opportunity equal apply please also they been more than what which include need seeking excellent successful join plus related demonstrated highly based full time employment qualifications".split(" "));
export function coverage(job:string,resume:string){
 const words=(s:string)=>s.toLowerCase().match(/[a-z][a-z0-9+#]{1,}/g)||[];
 const terms=[...new Set(words(job).filter(w=>(w.length>3||["sql","crm","aws","c++","c#","hr","ai","pmp","cpr","mba","seo","api"].includes(w))&&!stop.has(w)))];
 const known=new Set(words(resume));
 return {total:terms.length,matched:terms.filter(x=>known.has(x)),missing:terms.filter(x=>!known.has(x))};
}
