export default function Loading({label="Opening AI Coach"}:{label?:string}){
  return <div role="status" style={{minHeight:"100dvh",display:"grid",placeItems:"center",background:"#0b1020",color:"#f6f3ff",fontFamily:"system-ui",textAlign:"center"}}>
    <div><div aria-hidden="true" style={{margin:"0 auto 20px",width:66,height:66,borderRadius:21,background:"linear-gradient(135deg,#e0c3ff,#aa78d3)",color:"#17112b",fontSize:28,fontWeight:800,lineHeight:"66px"}}>AI</div>
    <strong style={{fontSize:22}}>AI Coach Directory</strong>
    <div style={{marginTop:10,fontSize:16,color:"#d7c7ec"}}>{label}…</div>
    <progress aria-label={label} style={{marginTop:22,accentColor:"#c698ef",width:140,height:6}} /></div>
  </div>;
}
